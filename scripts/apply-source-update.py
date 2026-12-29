#!/usr/bin/env python3
"""Verify/preview/apply a source snapshot update, with backups and guarded rollback. No DB, network or service changes."""
import argparse,datetime,difflib,hashlib,json,os,sys,tempfile
from pathlib import Path,PurePosixPath
ROOT=Path(__file__).resolve().parent
ALLOWED={'src','public','jobs','scripts','tests','docs'}
FORBIDDEN={'.git','.data','node_modules','.next','.migration-runtime','__pycache__'}
def digest(data):return hashlib.sha256(data).hexdigest()
def safe(root,name):
    if not isinstance(name,str) or not name or '\\' in name or '\x00' in name:raise ValueError('Invalid path')
    parts=PurePosixPath(name).parts
    if PurePosixPath(name).is_absolute() or '..' in parts or PurePosixPath(name).as_posix()!=name:raise ValueError('Unsafe path: '+name)
    p=root
    for part in parts:
        p=p/part
        if p.is_symlink():raise ValueError('Symlink refused: '+str(p))
    if p.exists() and not p.is_file():raise ValueError('Not a regular file: '+str(p))
    return p

def allowed(name):
    parts=PurePosixPath(name).parts
    return bool(parts) and parts[0] in ALLOWED and not any(p in FORBIDDEN or p.startswith('.env') or p=='.DS_Store' for p in parts)

def verify():
    expected={}
    for line in (ROOT/'SHA256SUMS').read_text().splitlines():
        value,name=line.split('  ',1)
        if len(value)!=64 or name in expected:raise ValueError('Invalid checksum list')
        if digest(safe(ROOT,name).read_bytes())!=value:raise ValueError('Checksum mismatch: '+name)
        expected[name]=value
    actual={p.relative_to(ROOT).as_posix() for p in ROOT.rglob('*') if p.is_file() and p.name!='SHA256SUMS' and p.name!='.DS_Store' and '__pycache__' not in p.parts}
    if actual!=set(expected):raise ValueError('Package inventory differs from SHA256SUMS')
    manifest=json.loads((ROOT/'manifest.json').read_text());seen=set()
    if manifest.get('format')!=1 or manifest.get('deleteFiles') or manifest.get('dataFiles'):raise ValueError('Unsupported package format')
    for entry in manifest['files']:
        name=entry['path']
        if not allowed(name) or name in seen:raise ValueError('Forbidden or duplicate payload: '+name)
        data=safe(ROOT/'code',name).read_bytes()
        if len(data)!=entry['size'] or digest(data)!=entry['sha256']:raise ValueError('Invalid payload: '+name)
        seen.add(name)
    return manifest

def atomic_write(dest,data,mode=0o644):
    dest.parent.mkdir(parents=True,exist_ok=True)
    fd,temp=tempfile.mkstemp(prefix='.'+dest.name+'.update-',dir=dest.parent)
    try:
        with os.fdopen(fd,'wb') as stream:stream.write(data)
        os.chmod(temp,mode);os.replace(temp,dest)
    finally:
        if os.path.exists(temp):os.unlink(temp)

def actual_hash(dest):return digest(dest.read_bytes()) if dest.exists() else None

def restore(target,backup,apply,manifest):
    base=target/'.migration-runtime'/'update-backups';raw=Path(backup).expanduser()
    if raw.is_symlink():raise ValueError('Symlink backup refused')
    backup=raw.resolve()
    if base not in backup.parents:raise ValueError('Backup must belong to the target project')
    journal=safe(backup,'applied.json');report=json.loads(journal.read_text())
    if report.get('target')!=str(target) or report.get('package')!=manifest['name'] or report.get('status')!='complete':raise ValueError('Backup does not describe a completed application of this package')
    plan=[]
    for row in report['actions']:
        if row['action']=='unchanged':continue
        if not allowed(row['path']):raise ValueError('Unsafe restore path')
        dest=safe(target,row['path'])
        if actual_hash(dest)!=row['after']:raise ValueError('File edited after update; preserve and merge manually: '+row['path'])
        content=safe(backup/'files',row['path']).read_bytes() if row['before'] is not None else None
        if content is not None and digest(content)!=row['before']:raise ValueError('Backup checksum mismatch: '+row['path'])
        plan.append((dest,content,dest.stat().st_mode&0o777));print(('RESTORE ' if content is not None else 'REMOVE-ADDED ')+row['path'])
    if not apply:print('Restore preview only; add --apply to restore.');return
    # Read current package files before restoring; they are available for recovery if an OS write fails.
    completed=[]
    try:
        for dest,content,mode in plan:
            current=dest.read_bytes()
            if content is None:dest.unlink()
            else:atomic_write(dest,content,mode)
            completed.append((dest,current,mode))
    except Exception:
        for dest,current,mode in reversed(completed):atomic_write(dest,current,mode)
        raise
    report['status']='restored';report['restoredAt']=datetime.datetime.now(datetime.timezone.utc).isoformat();atomic_write(journal,(json.dumps(report,ensure_ascii=False,indent=2)+'\n').encode())
    print('Restored only this update; project data and environment settings were not touched.')

def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('target',nargs='?');parser.add_argument('--verify-only',action='store_true');parser.add_argument('--apply',action='store_true');parser.add_argument('--diff',action='store_true');parser.add_argument('--report',type=Path);parser.add_argument('--restore',type=Path)
    args=parser.parse_args();manifest=verify();print(f"Verified {len(manifest['files'])} payload files.")
    if args.verify_only:return 0
    if not args.target:parser.error('target is required')
    target=Path(args.target).expanduser().resolve()
    if not target.is_dir() or not (target/'package.json').is_file():raise ValueError('Target is not a project directory')
    if target==ROOT or target in ROOT.parents or ROOT in target.parents:raise ValueError('Extract the update outside the target project')
    if args.restore:restore(target,args.restore,args.apply,manifest);return 0
    package=json.loads((target/'package.json').read_text())
    if package.get('name')!='wow-auction':raise ValueError('Target package is not wow-auction')
    missing=[name for name in manifest['requiredFiles'] if not safe(target,name).is_file()]
    if missing:raise ValueError('Required pre-12/18 equipment project files are missing; do not force this update:\n'+'\n'.join(missing[:30]))
    if args.report:
        report_path=args.report.expanduser().resolve()
        if report_path==target or target in report_path.parents or report_path==ROOT or ROOT in report_path.parents:raise ValueError('Report must be outside package and project')
        if args.report.is_symlink():raise ValueError('Symlink report refused')
    actions=[]
    for entry in manifest['files']:
        dest=safe(target,entry['path']);before=dest.read_bytes() if dest.exists() else None;after=safe(ROOT/'code',entry['path']).read_bytes()
        action='unchanged' if before==after else 'add' if before is None else 'replace'
        row={'path':entry['path'],'action':action,'before':digest(before) if before is not None else None,'after':digest(after),'mode':dest.stat().st_mode&0o777 if dest.exists() else 0o644}
        actions.append(row)
        if action!='unchanged':
            print(action.upper()+' '+entry['path'])
            if args.diff:
                try:print(''.join(difflib.unified_diff((before or b'').decode().splitlines(True),after.decode().splitlines(True),fromfile='target/'+entry['path'],tofile='update/'+entry['path'])),end='')
                except UnicodeDecodeError:print('Binary asset; compare SHA-256 in the report.')
    report={'package':manifest['name'],'target':str(target),'snapshotUpdate':True,'createdAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'actions':actions,'completed':[]}
    if args.report:atomic_write(report_path,(json.dumps(report,ensure_ascii=False,indent=2)+'\n').encode())
    pending=[row for row in actions if row['action']!='unchanged'];print(f'{len(pending)} files to write; {len(actions)-len(pending)} already current.')
    if not args.apply:print('PREVIEW ONLY. No project files changed. This is a snapshot replacement, not a three-way merge. Review --diff before applying to customized source.');return 0
    if not pending:print('Already up to date; no backup or changes needed.');return 0
    for row in actions:
        if actual_hash(safe(target,row['path']))!=row['before']:raise ValueError('Project changed during preview: '+row['path'])
    backup_base=target/'.migration-runtime'/'update-backups'
    for parent in [target/'.migration-runtime',backup_base]:
        if parent.is_symlink():raise ValueError('Symlink backup directory refused')
    backup=backup_base/(manifest['date'].replace('-','')+'-'+datetime.datetime.now(datetime.timezone.utc).strftime('%H%M%S-%f'));backup.mkdir(parents=True)
    for row in pending:
        if row['before'] is not None:
            source=safe(target,row['path']);content=source.read_bytes()
            if digest(content)!=row['before']:raise ValueError('Project changed before backup: '+row['path'])
            saved=backup/'files'/row['path'];atomic_write(saved,content,row['mode'])
            if actual_hash(saved)!=row['before']:raise ValueError('Backup verification failed')
    report['status']='applying';journal=backup/'applied.json';atomic_write(journal,(json.dumps(report,ensure_ascii=False,indent=2)+'\n').encode())
    try:
        for row in pending:
            dest=safe(target,row['path'])
            if actual_hash(dest)!=row['before']:raise ValueError('Project changed before writing: '+row['path'])
            atomic_write(dest,safe(ROOT/'code',row['path']).read_bytes(),row['mode']);report['completed'].append(row['path'])
            atomic_write(journal,(json.dumps(report,ensure_ascii=False,indent=2)+'\n').encode())
        report['status']='complete'
    except Exception:
        report['status']='rolled-back';report['manualRecovery']=[]
        for row in reversed(pending):
            if row['path'] not in report['completed']:continue
            dest=safe(target,row['path'])
            if actual_hash(dest)!=row['after']:report['manualRecovery'].append(row['path']);continue
            if row['before'] is None:dest.unlink()
            else:atomic_write(dest,safe(backup/'files',row['path']).read_bytes(),row['mode'])
        raise
    finally:atomic_write(journal,(json.dumps(report,ensure_ascii=False,indent=2)+'\n').encode())
    print('APPLIED. Verified backup and restore journal: '+str(backup))
    print('No .env, .data, database, Git, dependency lockfile or scheduler changes.')
    return 0
if __name__=='__main__':
    try:sys.exit(main())
    except Exception as error:print('ERROR: '+str(error),file=sys.stderr);sys.exit(1)
