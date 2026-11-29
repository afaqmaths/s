#!/usr/bin/env python3
"""Local private backup helper. No restore, upload, or production writes."""
import getpass, hashlib, json, pathlib, shutil, subprocess, sys
from datetime import datetime, timezone
from urllib.parse import urlparse, parse_qs

PROJECTS={"v5":"xcwuwflggiwkehzquugz","v6":"vinxlnepfemeftrlxwed"}
if not shutil.which("supabase"):
    sys.exit("Install the official Supabase CLI and Docker Desktop first.")
help_run=subprocess.run(["supabase","db","dump","--help"],capture_output=True,text=True)
if help_run.returncode or any(flag not in help_run.stdout for flag in ["--db-url","--role-only","--data-only","--use-copy","--file","--exclude"]):
    sys.exit("CLI dump flags differ; review official backup documentation before continuing.")
root=pathlib.Path(input("Private encrypted LOCAL backup directory (not Git or cloud sync): ").strip()).expanduser().resolve()
if any((p/".git").exists() for p in (root,*root.parents)):
    sys.exit("Do not store database backups inside a Git repository.")
if input("Confirm private encrypted storage and READ-ONLY backup: type BACKUP ").strip()!="BACKUP":
    sys.exit("Cancelled.")
stamp=datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
folder=root/("afaq-private-"+stamp)
folder.mkdir(parents=True,exist_ok=False,mode=0o700)
manifest={"created_utc":stamp,"scope":"database only; not storage objects or edge secrets; restore not tested","files":[]}
for label,ref in PROJECTS.items():
    uri=getpass.getpass(f"Private {label} Session pooler connection URI (hidden): ")
    parsed=urlparse(uri)
    host=parsed.hostname or ""
    direct=host==f"db.{ref}.supabase.co" and parsed.username=="postgres"
    pooler=host.endswith(".pooler.supabase.com") and parsed.username==f"postgres.{ref}"
    if parsed.scheme not in ("postgresql","postgres") or not (direct or pooler) or parsed.port!=5432 or not parsed.password:
        sys.exit(f"Unexpected {label} connection target; aborting without restore.")
    ssl=parse_qs(parsed.query).get("sslmode",[])
    if ssl and ssl[0] not in ("require","verify-ca","verify-full"):
        sys.exit("Use a TLS-protected connection URI.")
    if not ssl:uri+=("&" if parsed.query else "?")+"sslmode=require"
    dest=folder/label
    dest.mkdir(mode=0o700)
    for name,flags in [
        ("roles.sql",["--role-only"]),
        ("schema.sql",[]),
        ("data.sql",["--use-copy","--data-only","-x","storage.buckets_vectors","-x","storage.vector_indexes"])]:
        target=dest/name
        result=subprocess.run(["supabase","db","dump","--db-url",uri,"-f",str(target),*flags],capture_output=True)
        if result.returncode!=0 or not target.exists() or target.stat().st_size==0:
            sys.exit(f"Backup failed at {label}/{name}. Partial local files retained; no restore attempted. Review CLI privately.")
        digest=hashlib.sha256()
        with target.open("rb") as f:
            for part in iter(lambda:f.read(1024*1024),b""):digest.update(part)
        manifest["files"].append({"project":label,"file":name,"bytes":target.stat().st_size,"sha256":digest.hexdigest()})
        print("Saved locally:",label,name)
    del uri, parsed
(folder/"manifest.json").write_text(json.dumps(manifest,indent=2),encoding="utf-8")
print("Database dumps saved. NOT a complete backup until Storage objects, Edge code/config and restore are verified.")
print("Do not share the dumps or upload them to GitHub.")
