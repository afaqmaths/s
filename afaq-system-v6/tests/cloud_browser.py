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
school='00000000-0000-4000-8000-000000000101'
student='00000000-0000-4000-8000-000000000201'
data={'schools':[{'id':school,'name':'مدرسة اصطناعية'}],'memberships':[{'school_id':school,'role':'supervisor'}],'assignments':[],'students':[{'id':student,'display_name':'طالب اختبار','section':'6/4','short1':10}],'events':[],'awards':[],'resources':[],'news':[],'initiatives':[],'lessons':[],'home_settings':[],'audit':[],'questions':[],'grade_templates':[],'register':[],'attendance':[],'interface_versions':[]}
calls=[]
try:
 with sync_playwright() as p:
    browser=p.chromium.launch()
    ctx=browser.new_context(service_workers='block')
    def route(r):
        url=r.request.url
        if url.startswith(local+'/'):return r.continue_()
        if not url.startswith(base+'/'):return r.abort()
        headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,apikey,content-type','Access-Control-Allow-Methods':'POST,GET,OPTIONS'}
        if r.request.method=='OPTIONS':return r.fulfill(status=204,headers=headers)
        path=urlparse(url).path
        if path=='/auth/v1/token':out={'access_token':'synthetic-browser-token'}
        elif path=='/auth/v1/logout':out={}
        elif path.startswith('/rest/v1/v6_'):out=data[path.split('v6_',1)[1]]
        elif path=='/functions/v1/v6-centers':
            body=r.request.post_data_json;action=body['action'];d=body['data'];calls.append(action)
            assert body['school_id']==school
            if action=='event':
                assert d['student_id']==student and d['request_id']
                data['events'].append({'student_id':student,'kind':d['kind'],'points':int(d['points'])})
            elif action=='score':data['students'][0]['short1']=int(d['score'])
            elif action=='student_add':data['students'].append({'id':'new','display_name':d['name'],'section':d['section'],'short1':None})
            elif action=='nominate':data['awards'].append({'id':'award','student_id':d['student_id'],'activity':d['activity'],'status':'pending'})
            elif action=='approve':data['awards'][0]['status']='approved'
            elif action.endswith('_add'):
                table={'resource_add':'resources','news_add':'news','initiative_add':'initiatives','lesson_add':'lessons'}[action]
                data[table].append(dict(d,id=table,status='draft'))
            elif action.endswith('_publish'):
                table={'resource_publish':'resources','news_publish':'news','initiative_publish':'initiatives'}[action]
                data[table][0]['status']='published'
            elif action=='settings_save':data['home_settings']=[{'headline':d['headline']}]
            else:raise AssertionError(action)
            out={'id':'synthetic','duplicate':False}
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
    go('awards');submit('nominate',{'student_id':student,'activity':'short1','threshold':'9'});approve('approve')
    expect(page.locator('[data-print]')).to_have_count(1)
    go('curriculum');submit('resource_add',{'grade':'6','subject':'الرياضيات','title':'ورقة','body':'محتوى'});approve('resource_publish')
    go('news');submit('news_add',{'title':'خبر','body':'محتوى'});approve('news_publish')
    go('initiatives');submit('initiative_add',{'kind':'competition','title':'نجوم','body':'محتوى'});approve('initiative_publish')
    go('lessons');submit('lesson_add',{'section':'6/4','title':'درس تجريبي'})
    page.locator('[data-screen]').click();expect(page.locator('#screen h2')).to_have_text('درس تجريبي')
    expect(page.locator('#screen')).not_to_contain_text('طالب اختبار')
    go('settings');submit('settings_save',{'headline':'آفاق التجريبية'});expect(page.locator('#view')).to_contain_text('آفاق التجريبية')
    page.locator('#logout').click();expect(page.locator('#login')).to_be_visible()
    assert len(calls)==13,calls
    assert not errors,errors
    print('PASS browser eight centers, 13 mocked writes, selected student, approval, screen privacy, logout')
    browser.close()
finally:
 server.shutdown();server.server_close()
