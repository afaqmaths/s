#!/usr/bin/env python3
"""Run only locally, against the isolated V6 project. No production data.
Creates confirmed synthetic Auth accounts via the documented Auth Admin API.
Never pass an administrative key through chat, URL, git, or browser code.
"""
import getpass,json,secrets,urllib.request,urllib.error,uuid,sys
BASE="https://vinxlnepfemeftrlxwed.supabase.co"
KEY=input("V6 publishable key (Dashboard > API Keys): ").strip()
ADMIN=getpass.getpass("V6 legacy service_role key (hidden; stays in this process): ").strip()
if not KEY or not ADMIN or KEY==ADMIN:sys.exit("Missing keys or incorrect key types.")
if input("Type V6-STAGING to confirm synthetic test account creation: ").strip()!="V6-STAGING":sys.exit("Cancelled.")
def request(path,method="GET",body=None,token=None,admin=False,expect=None):
    if not path.startswith("/") or path.startswith("//"):raise ValueError("Invalid path")
    h={"apikey":ADMIN if admin else KEY,"Content-Type":"application/json"}
    if admin:h["Authorization"]="Bearer "+ADMIN
    elif token:h["Authorization"]="Bearer "+token
    if method=="POST" and path.startswith("/rest/v1/"):h["Prefer"]="return=representation"
    req=urllib.request.Request(BASE+path,data=None if body is None else json.dumps(body).encode(),headers=h,method=method)
    try:
        with urllib.request.urlopen(req,timeout=30) as response:
            if expect:raise AssertionError(f"Expected rejection {expect}, got {response.status}")
            raw=response.read()
            return json.loads(raw) if raw else None
    except urllib.error.HTTPError as e:
        if expect and e.code in expect:return None
        # Do not echo HTTP headers, password, or session tokens.
        raise RuntimeError(f"{method} {path.split('?')[0]}: HTTP {e.code}") from None
schools=request("/rest/v1/v6_schools?select=id,code",admin=True)
a=next(s["id"] for s in schools if s["code"]=="DEMO-A")
b=next(s["id"] for s in schools if s["code"]=="DEMO-B")
suffix=secrets.token_hex(5)
accounts={}
try:
    for label,school,role in [("supervisor-a",a,"supervisor"),("teacher-a",a,"teacher"),("supervisor-b",b,"supervisor"),("student-a",a,"student")]:
        email=f"v6-{label}-{suffix}@example.com"
        password=secrets.token_urlsafe(24)
        u=request("/auth/v1/admin/users","POST",{"email":email,"password":password,"email_confirm":True},admin=True)
        uid=u["id"]
        accounts[label]={"email":email,"password":password,"id":uid}
        request("/rest/v1/v6_memberships","POST",{"school_id":school,"user_id":uid,"role":role},admin=True)
        if role=="teacher":request("/rest/v1/v6_assignments","POST",{"school_id":school,"user_id":uid,"section":"6/4"},admin=True)
        auth=request("/auth/v1/token?grant_type=password","POST",{"email":email,"password":password})
        accounts[label]["token"]=auth["access_token"]
        me=request("/auth/v1/user",token=auth["access_token"])
        assert me["id"]==uid
        print("PASS confirmed login:",label)
    A,T,B,S=[accounts[x]["token"] for x in ("supervisor-a","teacher-a","supervisor-b","student-a")]
    def rows(table,token):
        return request("/rest/v1/v6_"+table+"?select=*",token=token)
    assert all(x["school_id"]==a for x in rows("students",A))
    assert all(x["school_id"]==a and x["section"]=="6/4" for x in rows("students",T))
    assert all(x["school_id"]==b for x in rows("students",B))
    assert not rows("students",S)
    st=next(x for x in rows("students",T) if x["short1"]==10)
    def command(token,school,action,data,expect=None):
        return request("/functions/v1/v6-centers","POST",{"action":action,"school_id":school,"data":data},token=token,expect=expect)
    ev={"student_id":st["id"],"kind":"plus","points":1,"reason":"اختبار مصادق عليه","request_id":str(uuid.uuid4())}
    first=command(T,a,"event",ev)
    duplicate=command(T,a,"event",ev)
    assert first["id"]==duplicate["id"] and duplicate["duplicate"] is True
    command(B,a,"event",ev,expect=(403,))
    command(S,a,"event",ev,expect=(403,))
    assert next(x for x in rows("students",T) if x["id"]==st["id"])["short1"]==st["short1"]
    award=command(T,a,"nominate",{"student_id":st["id"],"activity":"short1","threshold":10})
    if next(x for x in rows("awards",A) if x["id"]==award["id"])["status"]=="pending":
        command(T,a,"approve",{"id":award["id"]},expect=(403,))
        command(A,a,"approve",{"id":award["id"]})
    assert next(x for x in rows("awards",A) if x["id"]==award["id"])["status"]=="approved"
    print("PASS live Auth + RLS + gateway + persisted A+ + duplicate + award approval")
    for acc in accounts.values():request("/auth/v1/logout","POST",token=acc["token"])
finally:
    print("\nSynthetic accounts created in V6 only; retain credentials privately if needed.")
    for label,acc in accounts.items():
        print(label,acc["email"],acc["password"],sep=" | ")
    print("No administrative key or access token was printed. No production data was used.")
