"""Read CMaNGOS SQL as data (never execute SQL) and summarize reference drops."""
import csv
import gzip
import json
import re
import sys
from collections import defaultdict, Counter


def insert_rows(values):
    fields, field, quoted, escaped, active = [], [], False, False, False
    escapes = {'n': '\n', 'r': '\r', 't': '\t', '0': '\0'}
    for ch in values:
        if quoted:
            if escaped:
                field.append(escapes.get(ch, ch)); escaped = False
            elif ch == '\\': escaped = True
            elif ch == "'": quoted = False
            else: field.append(ch)
        elif ch == "'": quoted = True
        elif ch == '(':
            fields, field, active = [], [], True
        elif active and ch in ',)':
            value = ''.join(field).strip(); fields.append(None if value == 'NULL' else value); field = []
            if ch == ')':
                yield fields
                active = False
        elif active: field.append(ch)


def read_tables(filename, wanted, keep_columns=None):
    tables = {name: [] for name in wanted}; columns = {}; current = None; inserting = None
    opener = gzip.open if str(filename).endswith('.gz') else open
    with opener(filename, 'rt', encoding='utf-8', errors='replace') as stream:
        for line in stream:
            create = re.match(r'CREATE TABLE `([^`]+)`', line)
            if create:
                current = create[1]; columns[current] = []
            elif current and line.startswith('  `'):
                columns[current].append(line.split('`')[1])
            elif current and line.startswith(')'): current = None
            match = re.match(r'INSERT INTO `([^`]+)` VALUES\s*', line)
            if match: inserting = match[1] if match[1] in wanted else None
            if inserting and (match or line.startswith('(')):
                name = inserting
                for row in insert_rows(line[match.end():] if match else line):
                    if len(row) != len(columns[name]): raise ValueError('Column mismatch: ' + name)
                    tables[name].append({key:value for key,value in zip(columns[name], row) if keep_columns is None or key in keep_columns})
            if line.rstrip().endswith(';'): inserting = None
    return tables


def localized_names(classic_names, reference_names, translations, locale='zhTW'):
    # Numeric IDs alone are not sufficient across game versions. Confirm English identity too.
    def normalized(value): return ' '.join(value.casefold().split())
    return {int(row['entry']): row['Name'] for row in translations
            if row['locale'] == locale and row.get('Name') and (locale != 'zhTW' or re.search(r'[\u3400-\u9fff]', row['Name']))
            and int(row['entry']) in classic_names and int(row['entry']) in reference_names
            and normalized(classic_names[int(row['entry'])]) == normalized(reference_names[int(row['entry'])])}


def eligible(rows):
    totals = Counter()
    for row in rows:
        if int(row['groupid']) > 0 and float(row['ChanceOrQuestChance']) > 0:
            totals[int(row['groupid'])] += float(row['ChanceOrQuestChance'])
    for row in rows:
        chance, group = float(row['ChanceOrQuestChance']), int(row['groupid'])
        # Negative values are quest-only loot. Zero means the remainder of a group, not always zero probability.
        if chance > 0 or (chance == 0 and group > 0 and totals[group] < 100): yield row


def expand_loot(rows, references, trail=()):
    items = set()
    for row in eligible(rows):
        ref = int(row['mincountOrRef'])
        if ref < 0:
            target = -ref
            if target in trail: raise ValueError('Cyclic reference loot: ' + str(target))
            items.update(expand_loot(references.get(target, []), references, trail + (target,)))
        elif int(row['item']) > 0: items.add(int(row['item']))
    return items


def csv_rows(directory, name):
    with open(directory + '/' + name + '.csv', encoding='utf-8-sig') as stream:
        return list(csv.DictReader(stream))


def vendor_links(data, wanted):
    """Resolve direct and shared vendor lists; retain stock and condition metadata."""
    templates = defaultdict(list)
    for row in data.get('npc_vendor_template', []): templates[int(row['entry'])].append(row)
    direct = defaultdict(list)
    for row in data.get('npc_vendor', []): direct[int(row['entry'])].append(row)
    for creature in data['creature_template']:
        mob = int(creature['Entry'])
        rows = direct[mob] + templates[int(creature.get('VendorTemplateId') or 0)]
        seen = set()
        for row in rows:
            item = int(row['item'])
            signature = (item, int(row.get('condition_id') or 0))
            if item not in wanted or signature in seen: continue
            seen.add(signature)
            yield item, creature, {'stock': int(row.get('maxcount') or 0), 'restockSeconds': int(row.get('incrtime') or 0), 'conditionId': signature[1]}


def main(dump, directory, wanted_file, output, locale_file=None, template_file=None):
    wanted = set(json.load(open(wanted_file)))
    data = read_tables(dump, {'creature_template', 'creature', 'creature_loot_template', 'reference_loot_template', 'locales_creature', 'npc_vendor', 'npc_vendor_template'})
    for required in ('creature_template', 'creature', 'creature_loot_template', 'reference_loot_template'):
        if not data[required]: raise ValueError('Missing source table: ' + required)
    maps = {int(row['ID']): row for row in csv_rows(directory, 'Map')}
    uimaps = {int(row['ID']): row for row in csv_rows(directory, 'UiMap')}
    bounds = defaultdict(list)
    for row in csv_rows(directory, 'UiMapAssignment'):
        ui = uimaps.get(int(row['UiMapID']))
        if int(row['AreaID']) > 0 and ui and ui['Type'] == '3' and ui['System'] == '0':
            x1, x2 = sorted([float(row['Region_0']), float(row['Region_3'])]); y1, y2 = sorted([float(row['Region_1']), float(row['Region_4'])])
            if x2 > x1 and y2 > y1: bounds[int(row['MapID'])].append((x1, x2, y1, y2, int(row['UiMapID']), ui['Name_lang']))
    locales = {int(row['entry']): row.get('name_loc5') for row in data['locales_creature'] if row.get('name_loc5')}
    korean = {int(row['entry']): row.get('name_loc1') for row in data['locales_creature'] if row.get('name_loc1')}
    if locale_file and template_file:
        reference = read_tables(template_file, {'creature_template'}, {'entry', 'name'})['creature_template']
        translated = read_tables(locale_file, {'creature_template_locale'})['creature_template_locale']
        verified = localized_names({int(r['Entry']):r['Name'] for r in data['creature_template']},
                                   {int(r['entry']):r['name'] for r in reference}, translated)
        verified_ko = localized_names({int(r['Entry']):r['Name'] for r in data['creature_template']}, {int(r['entry']):r['name'] for r in reference}, translated, 'koKR')
        korean = {**verified_ko, **korean}
        locales = {**verified, **locales}
    locations = defaultdict(Counter); place_info = {}
    for row in data['creature']:
        mob, map_id = int(row['id']), int(row['map']); map_data = maps.get(map_id)
        if not map_data or map_data['InstanceType'] == '3': continue  # Don't recommend battleground spawns.
        instance = map_data['InstanceType'] in ('1', '2')
        if instance:
            key = 'map:' + str(map_id); name = map_data['MapName_lang']; approximate = False
        else:
            x, y = float(row['position_x']), float(row['position_y'])
            candidates = {(ui, name) for a, b, c, d, ui, name in bounds[map_id] if a <= x <= b and c <= y <= d}
            if len(candidates) == 1:
                ui, name = next(iter(candidates)); key = 'zone:' + str(ui); approximate = True
            else:
                key = 'map:' + str(map_id); name = map_data['MapName_lang']; approximate = True
        place_info[key] = {'id': key, 'name': name or '未確認地區', 'kind': 'dungeon' if instance else 'zone', 'approximate': approximate}
        locations[mob][key] += 1
    for language, suffix in [('en', 'enUS'), ('ko', 'koKR')]:
        try:
            localized_maps = {str(row['ID']): row['MapName_lang'] for row in csv_rows(directory, 'Map-' + suffix)}
            localized_zones = {str(row['ID']): row['Name_lang'] for row in csv_rows(directory, 'UiMap-' + suffix)}
            for key, place in place_info.items():
                kind, identity = key.split(':'); name = (localized_maps if kind == 'map' else localized_zones).get(identity)
                place.setdefault('names', {})['zh-TW'] = place['name']
                if name: place['names'][language] = name
        except FileNotFoundError:
            pass
    refs, loot = defaultdict(list), defaultdict(list)
    for row in data['reference_loot_template']: refs[int(row['entry'])].append(row)
    for row in data['creature_loot_template']: loot[int(row['entry'])].append(row)
    expanded = {}; by_item = defaultdict(list)
    for row in data['creature_template']:
        mob, loot_id = int(row['Entry']), int(row['LootId'])
        if not loot_id: continue
        if loot_id not in expanded: expanded[loot_id] = expand_loot(loot[loot_id], refs)
        # Unspawned templates may be unused or scripted; omit them rather than invent locations.
        if not locations[mob]: continue
        entry = {'id': mob, 'names': {'en': row['Name'], **({'zh-TW': locales[mob]} if mob in locales else {}), **({'ko': korean[mob]} if mob in korean else {})}, 'name': locales.get(mob) or row['Name'], 'nameLocale': 'zh_TW' if mob in locales else 'en_US', 'levelMin': int(row['MinLevel']), 'levelMax': int(row['MaxLevel']), 'rank': int(row['Rank']), 'locations': [place_info[k] for k, _ in locations[mob].most_common()]}
        for item in expanded[loot_id] & wanted: by_item[item].append(entry)
    result = {}
    for item, creatures in by_item.items():
        creatures.sort(key=lambda c: (c['nameLocale'] != 'zh_TW', c['name'], c['id']))
        places = Counter(p['id'] for creature in creatures for p in creature['locations'])
        result[str(item)] = {'kind': 'world_drop' if len(creatures) >= 25 else 'creature_drop', 'sourceCount': len(creatures), 'levelMin': min(c['levelMin'] for c in creatures), 'levelMax': max(c['levelMax'] for c in creatures), 'locations': [place_info[k] for k, _ in places.most_common(8)], 'creatures': creatures[:30]}
    for item, row, details in vendor_links(data, wanted):
        mob = int(row['Entry'])
        if not locations[mob]: continue
        vendor = {'id': mob, 'name': locales.get(mob) or row['Name'],
                  'names': {'en': row['Name'], **({'zh-TW': locales[mob]} if mob in locales else {}), **({'ko': korean[mob]} if mob in korean else {})},
                  'locations': [place_info[k] for k, _ in locations[mob].most_common()], **details}
        entry = result.setdefault(str(item), {'kind': 'vendor', 'sourceCount': 0, 'levelMin': 0, 'levelMax': 0, 'locations': [], 'creatures': []})
        entry.setdefault('vendors', []).append(vendor)
    with open(output, 'w', encoding='utf-8') as stream: json.dump(result, stream, ensure_ascii=False)
    print(json.dumps({'itemsWithSources': len(result), 'creatureTemplates': len(data['creature_template']), 'localizedCreatures': len(locales), 'wantedItems': len(wanted)}))


if __name__ == '__main__': main(*sys.argv[1:])
