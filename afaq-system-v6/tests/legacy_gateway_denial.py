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
        assert exc.code in (401,403),f"{name}: unexpected HTTP {exc.code}"
        print("PASS unauthenticated access denied:",name,exc.code)
print("PASS all",len(names),"staging gateway denial checks. Not an authenticated functionality test.")
