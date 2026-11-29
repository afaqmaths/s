"""Verify unauthenticated requests are rejected by V6 staging only."""
import json,re,urllib.request,urllib.error
from pathlib import Path
base="https://vinxlnepfemeftrlxwed.supabase.co"
key=json.loads(re.search(r'KEY=("[^"]+")',(Path.cwd()/"afaq-system-v6/cloud.html").read_text()).group(1))
names=["afaq-companion-2026","afaq-contest-v2","afaq-education-v7","afaq-home-extra-links","afaq-initiative-access","afaq-learning-paths","afaq-official-math","afaq-official-math-2026","afaq-photo-resync-v50","afaq-platform-api","afaq-portal-controls","afaq-public-hub","afaq-school-live-sessions","afaq-student-club-v1","afaq-student-records-v1","afaq-work-library","competition-auth","v6-centers"]
for name in names:
    request=urllib.request.Request(base+"/functions/v1/"+name,data=b"{}",headers={"apikey":key,"Content-Type":"application/json"},method="POST")
    try:
        with urllib.request.urlopen(request,timeout=20) as response:
            raise AssertionError(f"{name}: unauthenticated response {response.status}")
    except urllib.error.HTTPError as exc:
        body=exc.read(4096)
        if exc.code in (401,403):
            reason="gateway authorization"
        elif exc.code==503 and name!="v6-centers":
            assert json.loads(body).get("error")=="STAGING_LEGACY_LOCKED",f"{name}: unexpected 503 response"
            reason="explicit staging quarantine"
        elif exc.code==410 and name=="afaq-photo-resync-v50":
            assert body.decode("utf-8").strip()=="Photo import completed. This endpoint is disabled."
            reason="intentionally disabled endpoint"
        else:
            raise AssertionError(f"{name}: unexpected HTTP {exc.code}")
        print("PASS unauthenticated access denied:",name,exc.code,reason)
print("PASS all",len(names),"staging gateway denial checks. Not an authenticated functionality test.")
