import hashlib,json,shutil,subprocess,tempfile,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sha=lambda b:hashlib.sha256(b).hexdigest()
class SourceUpdateTests(unittest.TestCase):
 def setUp(self):
  self.temp=tempfile.TemporaryDirectory(prefix='wow-source-update-test-');self.root=Path(self.temp.name);self.package=self.root/'package';self.target=self.root/'target';self.package.mkdir();self.target.mkdir()
  shutil.copyfile(ROOT/'scripts/apply-source-update.py',self.package/'apply-update.py')
  (self.target/'package.json').write_text('{"name":"wow-auction"}')
  (self.target/'src/app/equipment').mkdir(parents=True);(self.target/'src/app/equipment/page.tsx').write_text('original source\n')
  (self.target/'.env.local').write_text('KEEP_LOCAL_SETTINGS=1\n');(self.target/'.data').mkdir();(self.target/'.data/history.json').write_text('KEEP_HISTORY')
  self.payload={'src/app/equipment/page.tsx':b'updated source\n','src/new.ts':b'new module\n'}
  self.manifest={'format':1,'name':'test-update','date':'2026-12-18','deleteFiles':[],'dataFiles':[],'requiredFiles':['src/app/equipment/page.tsx'],'files':[]}
  for name,data in self.payload.items():
   p=self.package/'code'/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(data);self.manifest['files'].append({'path':name,'size':len(data),'sha256':sha(data)})
  self.refresh_checksums()
 def tearDown(self):self.temp.cleanup()
 def refresh_checksums(self):
  (self.package/'manifest.json').write_text(json.dumps(self.manifest))
  (self.package/'SHA256SUMS').write_text(''.join(sha(p.read_bytes())+'  '+p.relative_to(self.package).as_posix()+'\n' for p in sorted(self.package.rglob('*')) if p.is_file() and p.name!='SHA256SUMS'))
 def run_update(self,*args):return subprocess.run(['python3',str(self.package/'apply-update.py'),str(self.target),*map(str,args)],text=True,capture_output=True)
 def test_preview_apply_idempotence_and_restore_preserve_environment_and_data(self):
  preview=self.run_update();self.assertEqual(preview.returncode,0,preview.stderr);self.assertEqual((self.target/'src/app/equipment/page.tsx').read_text(),'original source\n');self.assertFalse((self.target/'.migration-runtime').exists())
  applied=self.run_update('--apply');self.assertEqual(applied.returncode,0,applied.stderr)
  for name,data in self.payload.items():self.assertEqual((self.target/name).read_bytes(),data)
  backup=next((self.target/'.migration-runtime/update-backups').iterdir());self.assertEqual((backup/'files/src/app/equipment/page.tsx').read_text(),'original source\n')
  again=self.run_update('--apply');self.assertEqual(again.returncode,0);self.assertEqual(len(list((self.target/'.migration-runtime/update-backups').iterdir())),1)
  restored=self.run_update('--restore',backup,'--apply');self.assertEqual(restored.returncode,0,restored.stderr);self.assertEqual((self.target/'src/app/equipment/page.tsx').read_text(),'original source\n');self.assertFalse((self.target/'src/new.ts').exists())
  self.assertEqual((self.target/'.env.local').read_text(),'KEEP_LOCAL_SETTINGS=1\n');self.assertEqual((self.target/'.data/history.json').read_text(),'KEEP_HISTORY')
 def test_corrupt_package_is_rejected_before_writing(self):
  (self.package/'code/src/new.ts').write_text('corrupt')
  result=self.run_update('--apply');self.assertNotEqual(result.returncode,0);self.assertFalse((self.target/'src/new.ts').exists());self.assertFalse((self.target/'.migration-runtime').exists())
 def test_missing_prerequisite_is_rejected(self):
  (self.target/'src/app/equipment/page.tsx').unlink();result=self.run_update('--apply');self.assertNotEqual(result.returncode,0);self.assertFalse((self.target/'src/new.ts').exists())
 def test_symlink_target_cannot_write_outside_project(self):
  outside=self.root/'outside';outside.write_text('KEEP');(self.target/'src/new.ts').symlink_to(outside)
  result=self.run_update('--apply');self.assertNotEqual(result.returncode,0);self.assertEqual(outside.read_text(),'KEEP');self.assertEqual((self.target/'src/app/equipment/page.tsx').read_text(),'original source\n')
 def test_restore_refuses_to_overwrite_new_edits(self):
  self.assertEqual(self.run_update('--apply').returncode,0);backup=next((self.target/'.migration-runtime/update-backups').iterdir());(self.target/'src/new.ts').write_text('later edit')
  result=self.run_update('--restore',backup,'--apply');self.assertNotEqual(result.returncode,0);self.assertEqual((self.target/'src/new.ts').read_text(),'later edit');self.assertEqual((self.target/'src/app/equipment/page.tsx').read_text(),'updated source\n')
 def test_forbidden_payload_is_rejected(self):
  path='.env.local';data=b'forbidden';(self.package/'code'/path).write_bytes(data);self.manifest['files'].append({'path':path,'size':len(data),'sha256':sha(data)});self.refresh_checksums()
  result=self.run_update('--apply');self.assertNotEqual(result.returncode,0);self.assertEqual((self.target/'.env.local').read_text(),'KEEP_LOCAL_SETTINGS=1\n')
if __name__=='__main__':unittest.main()
