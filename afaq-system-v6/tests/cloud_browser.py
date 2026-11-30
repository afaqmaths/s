from pathlib import Path
import functools, http.server, threading, json, urllib.request, urllib.error, re
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

ROOT=Path.cwd()
html=(ROOT/'afaq-system-v6/cloud.html').read_text()
key=json.loads(re.search(r'KEY=("[^"]+")',html).group(1))
base='https://vinxlnepfemeftrlxwed.supabase.co'
# This real request has no user session; it must not permit a write.
req=urllib.request.Request(base+'/functions/v1/v6-centers',data=b'{}',headers={'apikey':key,'Content-Type':'application/json'},method='POST')
try:
    with urllib.request.urlopen(req,timeout=20) as resp:
        raise AssertionError('Unauthenticated command accepted: '+str(resp.status))
except urllib.error.HTTPError as e:
    assert e.code in (401,403),f'Unexpected gateway status {e.code}'
    print('PASS live cloud gateway rejects unauthenticated write:',e.code)

server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
local=f'http://127.0.0.1:{server.server_port}'
school='b5886c2f-d17f-49d2-a334-f16325ecf221'
student='00000000-0000-4000-8000-000000000201'
data={'schools':[{'id':school,'name':'مدرسة اصطناعية','code':'DEMO-A'}],'memberships':[{'school_id':school,'role':'supervisor'}],'assignments':[],'students':[{'id':student,'display_name':'طالب اختبار','section':'6/4','short1':10}],'events':[],'awards':[],'resources':[],'news':[],'initiatives':[],'lessons':[],'home_settings':[],'audit':[],'questions':[],'grade_templates':[],'register':[],'attendance':[],'interface_versions':[]}
data['admin_links']=[]
home_js=(ROOT/'afaq-system-v6/homepage-config.js').read_text()
home_payload=json.loads(re.search(r'const V6_HOME_DEFAULT=(\{[^\n]+\});',home_js).group(1))
public_home=[{'payload':home_payload,'revision':1}]
# Read-only live test; no actual user records.
public_req=urllib.request.Request(base+'/rest/v1/v6_homepage_public?select=payload,revision&id=eq.1',headers={'apikey':key})
with urllib.request.urlopen(public_req,timeout=20) as response:
    actual=json.load(response)
    assert len(actual)==1 and len(actual[0]['payload']['categories'])==6
    print('PASS public homepage configuration is readable through the real REST API')
calls=[]
try:
 with sync_playwright() as p:
    browser=p.chromium.launch()
    ctx=browser.new_context(service_workers='block')
    def route(r):
        url=r.request.url
        if url.startswith(local+'/'):return r.continue_()
        if not url.startswith(base+'/'):return r.abort()
        headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,apikey,content-type,prefer','Access-Control-Allow-Methods':'POST,GET,PATCH,OPTIONS'}
        if r.request.method=='OPTIONS':return r.fulfill(status=204,headers=headers)
        path=urlparse(url).path
        if path=='/auth/v1/token':out={'access_token':'synthetic-browser-token'}
        elif path=='/auth/v1/logout':out={}
        elif path=='/auth/v1/user':out={'id':'mock-supervisor'}
        elif path=='/rest/v1/v6_homepage_public':
            if r.request.method=='PATCH':
                assert r.request.headers.get('authorization')=='Bearer synthetic-browser-token'
                body=r.request.post_data_json
                assert body['revision']==public_home[0]['revision']+1
                public_home[0]=body
            out=public_home
        elif path.startswith('/storage/v1/object/list/'):out=[]
        elif path.startswith('/rest/v1/v6_'):out=data[path.split('v6_',1)[1]]
        elif path=='/functions/v1/v6-centers':
            body=r.request.post_data_json;action=body['action'];d=body['data'];calls.append(action)
            assert body['school_id']==school
            result_id='synthetic'
            if action=='news_add' and d['title'].startswith('اختبار المتصفح V6 '):
                result_id='acceptance-news'
                data['news'].append(dict(d,id=result_id,status='draft'))
                data['audit'].append({'object_id':result_id,'action':'news_add','actor':'mock-supervisor'})
            elif action=='news_publish' and d.get('id')=='acceptance-news':
                next(x for x in data['news'] if x['id']=='acceptance-news')['status']='published'
                data['audit'].append({'object_id':'acceptance-news','action':'news_publish','actor':'mock-supervisor'})
            elif action=='event':
                assert d['student_id']==student and d['request_id']
                data['events'].append({'student_id':student,'kind':d['kind'],'points':int(d['points'])})
            elif action=='score':data['students'][0]['short1']=int(d['score'])
            elif action=='student_add':data['students'].append({'id':'new','display_name':d['name'],'section':d['section'],'short1':None})
            elif action=='nominate':data['awards'].append({'id':'award','student_id':d['student_id'],'activity':d['activity'],'status':'pending'})
            elif action=='approve':data['awards'][0]['status']='approved'
            elif action=='template_add':data['grade_templates'].append(dict(d,id='template',version=1))
            elif action=='register_save':
                marks=d['marks'];cw=sum(v for k,v in marks.items() if k!='final')
                data['register']=[dict(d,id='register',coursework=cw,final=marks['final'],total=cw+marks['final'],indicator=float(d['participation'])/2,status='draft',revision=int(d['revision'])+1)]
            elif action in ('register_approve','register_reopen'):
                data['register'][0]['status']='approved' if action=='register_approve' else 'draft'
                data['register'][0]['revision']+=1
            elif action=='question_add':data['questions'].append(dict(d,id='question',status='draft'))
            elif action=='question_approve':data['questions'][0]['status']='approved'
            elif action=='attendance_save':data['attendance']=[dict(d,id='attendance')]
            elif action=='interface_save':data['interface_versions'].append(dict(d,id='version',state='draft'))
            elif action=='interface_publish':data['interface_versions'][0]['state']='published'
            elif action.endswith('_add'):
                table={'resource_add':'resources','news_add':'news','initiative_add':'initiatives','lesson_add':'lessons'}[action]
                data[table].append(dict(d,id=table,status='draft'))
            elif action.endswith('_publish'):
                table={'resource_publish':'resources','news_publish':'news','initiative_publish':'initiatives'}[action]
                data[table][0]['status']='published'
            elif action=='settings_save':data['home_settings']=[{'headline':d['headline']}]
            else:raise AssertionError(action)
            out={'id':result_id,'duplicate':False}
        else:return r.abort()
        return r.fulfill(status=200,headers=headers,json=out)
    ctx.route('**/*',route)
    page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(local+'/afaq-system-v6/cloud.html')
    page.locator('[name=email]').fill('demo@example.invalid');page.locator('[name=password]').fill('not-a-real-password');page.locator('#login-form button').click()
    expect(page.locator('#nav button')).to_have_count(8)
    def go(name):
        page.locator('[data-page='+name+']').first.click()
        expect(page.locator('#status')).to_have_text('تم تحميل البيانات من قاعدة V6.')
    def submit(action,fields):
        f=page.locator('form[data-action='+action+']')
        for k,v in fields.items():
            loc=f.locator('[name='+k+']')
            if loc.evaluate('(e)=>e.tagName')=='SELECT':loc.select_option(v)
            else:loc.fill(v)
        f.locator('button').click()
        expect(page.locator('#status')).to_have_text('تم الحفظ في قاعدة البيانات السحابية.')
    def approve(action):
        page.locator('button[data-action='+action+']').click()
        expect(page.locator('#status')).to_have_text('تم الحفظ في قاعدة البيانات السحابية.')
    expect(page.locator('#status')).to_have_text('تم تحميل البيانات من قاعدة V6.')
    submit('student_add',{'name':'طالب إضافي','section':'6/4'})
    go('grades');page.locator('[data-select="'+student+'"]').click()
    submit('event',{'kind':'plus','points':'1','reason':'اختبار'})
    expect(page.locator('tr.selected td').nth(3)).to_have_text('1')
    submit('score',{'score':'9'})
    submit('template_add',{'title':'استمارة','academic_year':'2026/2027','subject':'الرياضيات','grade':'6','term':'1'})
    submit('register_save',{'mark_oral':'8','mark_homework':'9','mark_short_questions':'8','mark_short_tests':'18','mark_project':'10','mark_final':'36','diagnostic':'7','participation':'32'})
    expect(page.locator('#view')).to_contain_text('89 / 100')
    expect(page.locator('#view')).to_contain_text('16')
    submit('register_approve',{})
    expect(page.locator('form[data-action=register_save]')).to_have_count(0)
    submit('register_reopen',{})
    expect(page.locator('form[data-action=register_save]')).to_have_count(1)
    go('awards');submit('nominate',{'student_id':student,'activity':'short1','threshold':'9'});approve('approve')
    expect(page.locator('[data-print]')).to_have_count(1)
    go('curriculum');submit('resource_add',{'grade':'6','subject':'الرياضيات','title':'ورقة','body':'محتوى'});approve('resource_publish')
    submit('question_add',{'grade':'6','subject':'الرياضيات','unit':'الأعداد','prompt':'2+2','answer':'4','visibility':'school'});approve('question_approve')
    go('news');submit('news_add',{'title':'خبر','body':'محتوى'});approve('news_publish')
    go('initiatives');submit('initiative_add',{'kind':'competition','title':'نجوم','body':'محتوى'});approve('initiative_publish')
    go('lessons');submit('lesson_add',{'section':'6/4','title':'درس تجريبي'})
    submit('attendance_save',{'lesson_id':'lessons','student_id':student,'state':'present'})
    page.locator('[data-screen]').click();expect(page.locator('#screen h2')).to_have_text('درس تجريبي')
    expect(page.locator('#screen')).not_to_contain_text('طالب اختبار')
    go('settings');submit('settings_save',{'headline':'آفاق التجريبية'});expect(page.locator('#view')).to_contain_text('آفاق التجريبية')
    submit('interface_save',{'headline':'إصدار تجريبي'});approve('interface_publish')
    expect(page.locator('#view')).to_contain_text('published')
    studio=page.locator('#v6-home-studio')
    expect(studio.locator('[role=status]')).to_contain_text('تم تحميل الإصدار')
    lf=studio.locator('#v6-home-link')
    lf.locator('[name=title]').fill('رابط اختبار الصفحة')
    lf.locator('[name=url]').fill('https://example.org/')
    lf.locator('button[type=submit],button:not([type])').first.click()
    expect(studio).to_contain_text('رابط اختبار الصفحة')
    studio.locator('#v6-home-publish').click()
    expect(studio.locator('[role=status]')).to_contain_text('تم النشر والتحقق')
    public=ctx.new_page();public.on('pageerror',lambda e:errors.append(str(e)))
    public.goto(local+'/afaq-system-v6/index.html')
    expect(public.locator('.afaq-gilded-blackhole')).to_have_count(1)
    expect(public.locator('.afa2-track')).to_have_count(6)
    expect(public.locator('.afa2-planet')).to_have_count(12)
    expect(public.locator('#honor-board .tile')).to_have_count(6)
    expect(public.get_by_role('link',name='رابط اختبار الصفحة')).to_be_visible()
    expect(public.locator('img[src*="afaq-math-hero-20261113"]')).to_have_count(0)
    public.locator('[data-home-motion]').first.click()
    expect(public.locator('.v6-home')).to_have_class(re.compile('motion-off'))
    public.close()
    page.locator('#acceptance-check').click()
    expect(page.locator('#acceptance-result')).to_contain_text('نجح الاختبار: تسجيل الدخول')
    expect(page.locator('#status')).to_have_text('تم تحميل البيانات من قاعدة V6.')
    page.locator('#logout').click();expect(page.locator('#login')).to_be_visible()
    assert len(calls)==24,calls
    assert not errors,errors
    print('PASS browser eight centers, 24 mocked writes including authenticated acceptance flow, extended grade register, question bank, attendance, interface versions, selected student, approval, screen privacy, logout')
    browser.close()
finally:
 server.shutdown();server.server_close()
