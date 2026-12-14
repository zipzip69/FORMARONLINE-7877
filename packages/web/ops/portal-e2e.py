import base64
import hmac
import io
from PIL import Image
import json
import re
import struct
import sys
import time
from playwright.sync_api import sync_playwright, expect

expect.set_options(timeout=14000)

def track(page):
    page.on("response",lambda r: print(f"Browser: {r.status} {r.url.split('/api/',1)[1].split('?',1)[0]}",file=sys.stderr,flush=True) if "/api/" in r.url and r.status>=500 else None)
    page.on("pageerror",lambda e: print(f"Browser: erro JS {e.name}",file=sys.stderr,flush=True))

args = json.load(sys.stdin)
origin, fixtures, secret, classes = (args[k] for k in ('origin','fixtures','base32','classes'))

def otp():
    key = base64.b32decode(secret + '=' * (-len(secret) % 8), casefold=True)
    digest = hmac.digest(key, struct.pack('>Q', int(time.time()) // 30), 'sha1')
    return f'{(int.from_bytes(digest[digest[-1] & 15:][:4], "big") & 0x7fffffff) % 1000000:06d}'

procedures = {'me':None, 'adminOverview':None, 'learnerOverview':None,
              'createClass':{'name':'Ensaio','description':'Recurso fictício'},
              'enroll':{'classId':'26afec57-348c-4c66-aee3-d494c65b228c','userId':'synthetic-test'},
              'editMaterial':{'id':'26afec57-348c-4c66-aee3-d494c65b228c','title':'Ensaio','body':'Recurso fictício'},
              'removeMaterial':{'id':'26afec57-348c-4c66-aee3-d494c65b228c'},
              'addMaterial':{'classId':'26afec57-348c-4c66-aee3-d494c65b228c','title':'Ensaio','body':'Recurso fictício'}}

def rpc(ctx, name, data=None, expected=200, headers=None):
    route = name if '/' in name else 'portal/'+name
    r = ctx.request.post(f'{origin}/api/rpc/{route}', headers=headers or {'Origin':origin, 'Sec-Fetch-Site':'same-origin'}, data={'json':data} if data is not None else {})
    assert r.status == expected, (name, r.status, expected)
    if expected == 200:
        assert r.headers.get('cache-control') == 'no-store'
        if route.startswith(('portal/', 'backoffice/', 'trainer/')): assert 'access-control-allow-origin' not in r.headers
        return r.json()['json']

def login(page, fixture, expected):
    page.goto(origin + '/area-reservada')
    page.get_by_label('E-mail').fill(fixture['email'])
    page.get_by_label('Palavra-passe').fill(fixture['password'])
    with page.expect_response(lambda r: '/api/auth/sign-in/email' in r.url) as res:
        page.get_by_role('button', name='Entrar', exact=True).click()
    assert res.value.status == 200, ('sign-in', res.value.status)
    if expected == 'totp':
        expect(page.get_by_role('heading', name='Verificação em dois passos')).to_be_visible()
    else:
        expect(page).to_have_url(origin + expected)

path = args['path']
uid = '26afec57-348c-4c66-aee3-d494c65b228c'
exceptions = {'materials':'inherit','roster':'inherit'}
content = {'title':'Página de ensaio revisada','description':'Metadados fictícios de segunda revisão','blocks':[]}
course = {'slug':args['courseSlug'],'title':'Formação fictícia publicada','summary':'Resumo fictício', 'description':'Conteúdo fictício','category':'Ensaio','modality':'Online','durationHours':8,'location':'Teste','availability':'closed','status':'draft'}
nav = {'header':[{'label':'Página de ensaio','path':path}],'footer':[{'label':'Rodapé de ensaio','path':path}]}
private = { 'backoffice/cms/pages':None, 'backoffice/cms/pageDraft':{'path':path}, 'backoffice/cms/history':{'path':path}, 'backoffice/cms/pageVersion':{'path':path,'revision':1}, 'backoffice/cms/pageSave':{'path':path,'content':content,'revision':0}, 'backoffice/cms/pageState':{'path':path,'revision':1,'state':'publish'}, 'backoffice/cms/menuGet':None,'backoffice/cms/menuSave':{'content':nav,'publish':False}, 'backoffice/cms/courses':None, 'backoffice/cms/courseSave':course, 'backoffice/accounts/list':None, 'backoffice/accounts/create':{**args['trainer'],'name':'Formador fictício','role':'trainer'}, 'backoffice/accounts/accountState':{'id':uid,'suspend':True}, 'backoffice/accounts/profileSave':{'name':args['profileName'],'grants':['materials']}, 'backoffice/accounts/trainerAssign':{'userId':uid,'classId':uid,'profileId':uid,'exceptions':exceptions}, 'backoffice/accounts/trainerRevoke':{'userId':uid,'classId':uid}, 'backoffice/accounts/classEdit':{'id':uid,'name':'Turma fictícia','description':'Ensaio'}, 'backoffice/accounts/unenroll':{'userId':uid,'classId':uid}, 'backoffice/accounts/learnerPreview':{'id':uid}, 'backoffice/accounts/audit':None, 'trainer/overview':None, 'trainer/materialAdd':{'classId':uid,'title':'Material de ensaio','body':'Texto fictício'} }

def backoffice(browser, admin, page):
    viewer = browser.new_context(viewport={'width':390,'height':900}); published=viewer.new_page()
    page.get_by_role('button',name='Site público',exact=True).click()
    page.get_by_role('button',name='+ Nova página').click()
    page.get_by_label('Endereço da página').fill(path.split('/')[-1]); page.get_by_label('Título da página').fill('Página de ensaio original');page.get_by_label('Descrição da página e SEO').fill('Metadados fictícios de primeira revisão')
    page.get_by_role('button',name='+ Texto',exact=True).click();page.get_by_label('Título do bloco 1').fill('Bloco fictício de texto')
    page.get_by_role('button',name='+ Fotografia',exact=True).click();page.get_by_label('Título do bloco 2').fill('Bloco fictício de imagem');page.get_by_label('Texto alternativo 2').fill('Retângulo verde fictício')
    image=io.BytesIO();Image.new('RGB',(240,140),'#35795a').save(image,format='PNG')
    page.get_by_label('Carregar fotografia 2').set_input_files({'name':'ficticia.png','mimeType':'image/png','buffer':image.getvalue()})
    expect(page.locator('.bo-thumbnail')).to_be_visible()
    page.get_by_label('Subir bloco 2').click();page.get_by_label('Estilo do bloco 1').select_option('forest')
    page.get_by_role('button',name='Pré-visualizar',exact=True).click();expect(page.get_by_role('heading',name='Página de ensaio original')).to_be_visible()
    page.get_by_role('button',name='Guardar rascunho',exact=True).click();expect(page.get_by_text('Revisão 1',exact=True)).to_be_visible()
    assert rpc(viewer,'cms/page',{'path':path}) is None
    rpc(admin,'backoffice/cms/pageSave',private['backoffice/cms/pageSave'],409)
    published.goto(origin+path);expect(published.get_by_role('heading',name='Página não encontrada')).to_be_visible()
    page.get_by_role('button',name='Publicar no teste',exact=True).click();expect(page.get_by_text('Publicada apenas na pré-visualização.')).to_be_visible()
    published.reload();expect(published.get_by_role('heading',name='Página de ensaio original')).to_be_visible();expect(published).to_have_title('Página de ensaio original | FORMARONLINE')
    expect(published.locator('meta[name=description]')).to_have_attribute('content','Metadados fictícios de primeira revisão')
    assert published.locator('.cms-block').first.get_attribute('data-theme')=='forest'
    assert published.get_by_alt_text('Retângulo verde fictício').evaluate('(img) => img.complete && img.naturalWidth > 0')
    assert published.evaluate('document.documentElement.scrollWidth <= innerWidth')
    rpc(admin,'backoffice/cms/pageSave',{'path':path,'content':content,'revision':1})
    assert rpc(viewer,'cms/page',{'path':path})['content']['title']=='Página de ensaio original'
    assert len(rpc(admin,'backoffice/cms/history',{'path':path}))==2
    assert rpc(admin,'backoffice/cms/pageVersion',{'path':path,'revision':1})['title']=='Página de ensaio original'
    if args['canTestMenu']:
        rpc(admin,'backoffice/cms/menuSave',{'content':nav,'publish':False});assert rpc(viewer,'cms/menu') is None
        rpc(admin,'backoffice/cms/menuSave',{'content':nav,'publish':True});assert rpc(viewer,'cms/menu')==nav
        published.reload();expect(published.get_by_role('navigation',name='Rodapé').get_by_text('Rodapé de ensaio')).to_be_visible()
    rpc(admin,'backoffice/cms/pageState',{'path':path,'revision':2,'state':'unpublish'});assert rpc(viewer,'cms/page',{'path':path}) is None
    rpc(admin,'backoffice/cms/pageState',{'path':path,'revision':2,'state':'archive'});assert rpc(viewer,'cms/page',{'path':path})=={'archived':True,'content':None}
    rpc(admin,'backoffice/cms/courseSave',course);rpc(viewer,'catalog/detail',{'slug':course['slug']},404)
    rpc(admin,'backoffice/cms/courseSave',{**course,'status':'published'});assert rpc(viewer,'catalog/detail',{'slug':course['slug']})['title']==course['title']
    rpc(admin,'backoffice/cms/courseSave',{**course,'title':'Formação modificada'});assert rpc(viewer,'catalog/detail',{'slug':course['slug']})['title']==course['title']
    rpc(admin,'backoffice/cms/courseSave',{**course,'status':'archived'});rpc(viewer,'catalog/detail',{'slug':course['slug']},404)
    viewer.close()
    print('CMS: editor em browser, fotografia fictícia, ordem/tema, SEO, rascunhos, versões, publicação, menu e catálogo.',flush=True)
    page.get_by_role('button',name='Contas e perfis').click()
    page.get_by_label('Nome da conta').fill('Formador fictício');page.get_by_label('E-mail da conta').fill(args['trainer']['email']);page.get_by_label('Palavra-passe inicial').fill(args['trainer']['password']);page.get_by_label('Tipo de conta').select_option('trainer');page.get_by_role('button',name='Criar conta',exact=True).click()
    expect(page.get_by_text('Conta de teste criada.')).to_be_visible()
    rpc(admin,'backoffice/accounts/create',{**args['newLearner'],'name':'Novo formando fictício','role':'learner'})
    c=rpc(admin,'backoffice/accounts/list');ids=[next(row['id'] for row in c['classes'] if row['name']==title) for title in classes];train_id=next(x['id'] for x in c['users'] if x['email']==args['trainer']['email'])
    page.get_by_role('button',name='Perfis-base').click();page.get_by_label('Nome do perfil').fill(args['profileName']);page.get_by_label('Adicionar materiais').check();page.get_by_role('button',name='Guardar perfil').click();expect(page.get_by_text('Perfil guardado.')).to_be_visible()
    page.get_by_role('button',name='Contas',exact=True).click();page.get_by_role('button',name=re.compile('Formador fictício')).click();page.get_by_label('Turma a atribuir').select_option(ids[0]);page.get_by_label('Perfil-base').select_option(label=args['profileName']);page.get_by_label('Consultar lista de formandos').select_option('allow');page.get_by_role('button',name='Guardar atribuição').click();expect(page.get_by_role('heading',name=classes[0])).to_be_visible()
    trainer=browser.new_context(viewport={'width':390,'height':900}); trainer_page=trainer.new_page();track(trainer_page);login(trainer_page,args['trainer'],'/formadores');expect(trainer_page.get_by_role('heading',name=classes[0])).to_be_visible();expect(trainer_page.get_by_text('Formando fictício A',exact=True)).to_be_visible();expect(trainer_page.get_by_role('heading',name=classes[1])).to_have_count(0)
    assert trainer_page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    for route, sample in private.items():
        if route.startswith('backoffice/'): rpc(trainer,route,sample,403)
    denied={'classId':ids[1],'title':'Material bloqueado','body':'Texto fictício'}
    rpc(trainer,'trainer/materialAdd',denied,403)
    trainer_page.get_by_label('Título do material').fill('Material do formador');trainer_page.get_by_label('Conteúdo do material').fill('Conteúdo fictício do formador.');trainer_page.get_by_role('button',name='Adicionar material',exact=True).click();expect(trainer_page.get_by_text('Material adicionado.')).to_be_visible()
    assignment=rpc(admin,'backoffice/accounts/list')['assignments'][0];rpc(admin,'backoffice/accounts/trainerAssign',{**assignment,'exceptions':{'materials':'deny','roster':'deny'}})
    rpc(trainer,'trainer/materialAdd',{**denied,'classId':ids[0]},403);t=rpc(trainer,'trainer/overview');assert len(t)==1 and not t[0]['canAdd'] and t[0]['learners'] is None
    rpc(admin,'backoffice/accounts/trainerRevoke',{'userId':train_id,'classId':ids[0]});assert rpc(trainer,'trainer/overview')==[]
    rpc(admin,'backoffice/accounts/trainerAssign',assignment)
    rpc(admin,'backoffice/accounts/accountState',{'id':train_id,'suspend':True});rpc(trainer,'trainer/overview',expected=401);trainer.close()
    page.get_by_role('button',name=re.compile('Formando fictício A')).click();page.get_by_role('button',name='Pré-visualizar área do formando').click();expect(page.get_by_role('heading',name=classes[0])).to_be_visible();expect(page.get_by_role('heading',name=classes[1])).to_have_count(0);assert rpc(admin,'me')['role']=='admin'
    page.get_by_role('button',name='Auditoria').click();expect(page.get_by_text('conta.suspender',exact=True)).to_be_visible()
    print('Contas e perfis: criação, herança, exceções allow/deny, isolamento por turma, suspensão, pré-visualização e auditoria.',flush=True)

def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
        admin = browser.new_context(viewport={'width':1440,'height':1000}); page = admin.new_page(); track(page)
        for procedure, data in {**procedures, **private}.items(): rpc(admin, procedure, data, 401)
        assert admin.request.post(origin + '/api/auth/sign-up/email', headers={'Origin':origin}, data={}).status == 404
        assert admin.request.post(origin + '/api/auth/sign-in/email', headers={'Origin':'https://formaronline.test'}, data={}).status == 403
        assert admin.request.fetch(origin + '/api/rpc/portal/me',method='OPTIONS',headers={'Origin':'https://formaronline.test'}).status == 403
        page.goto(origin + '/administracao'); expect(page).to_have_url(origin + '/area-reservada')
        assert page.get_by_role('heading',name=re.compile('Área reservada')).is_visible()
        login(page, fixtures[0], 'totp')
        rpc(admin, 'adminOverview', expected=401)
        invalid = str((int(otp()) + 321) % 1000000).zfill(6)
        page.get_by_label('Código de autenticação').fill(invalid)
        page.get_by_role('button', name='Verificar e entrar').click()
        expect(page.get_by_role('alert')).to_contain_text('Código inválido')
        rpc(admin, 'adminOverview', expected=401)
        page.get_by_label('Código de autenticação').fill(otp())
        with page.expect_response(lambda r: '/api/auth/two-factor/verify-totp' in r.url) as verified:
            page.get_by_role('button', name='Verificar e entrar').click()
        assert verified.value.status == 200, ('totp', verified.value.status)
        expect(page).to_have_url(origin + '/administracao')
        expect(page.get_by_role('heading',name='Turmas',exact=True)).to_be_visible()
        cookie = next(c for c in admin.cookies() if 'session_token' in c['name'])
        assert cookie['secure'] and cookie['httpOnly'] and cookie['sameSite'] == 'Strict'
        rpc(admin, 'learnerOverview', expected=403)
        rpc(admin, 'createClass', {'name':' ','description':'Fictícia'}, 400)
        for i, title in enumerate(classes):
            page.locator('#class-name').fill(title)
            page.locator('#class-description').fill('Descrição exclusivamente fictícia.')
            page.get_by_role('button', name='Criar turma').click()
            expect(page.get_by_role('heading', name=title)).to_be_visible()
            info = rpc(admin, 'adminOverview')
            class_id = next(c['id'] for c in info['classes'] if c['name'] == title)
            page.locator('#enroll-class').select_option(class_id)
            page.locator('#enroll-learner').select_option(fixtures[i+1]['id'])
            page.get_by_role('button', name='Matricular', exact=True).click()
            expect(page.get_by_text('Matrícula confirmada.')).to_be_visible()
            rpc(admin, 'enroll', {'classId':class_id, 'userId':fixtures[i+1]['id']})
            page.locator('#material-class').select_option(class_id)
            page.locator('#material-title').fill(f'Material fictício {i}')
            page.locator('#material-body').fill(f'Texto privado de teste {i}.')
            page.get_by_role('button', name='Adicionar material', exact=True).click()
            expect(page.get_by_text(f'Material fictício {i}',exact=True)).to_be_visible()
        page.reload(); expect(page.get_by_role('heading', name=classes[1])).to_be_visible()
        page.goto(origin+'/formandos'); expect(page.get_by_text('O seu perfil não dá acesso')).to_be_visible()
        print('Administração: login, MFA, bloqueios, criação, matrículas, materiais e recarregamento.', flush=True)
        for i in range(2):
            ctx = browser.new_context(viewport={'width':390 if i == 0 else 1440,'height':900}); learner = ctx.new_page(); track(learner)
            login(learner, fixtures[i+1], '/formandos')
            expect(learner.get_by_role('heading', name=classes[i])).to_be_visible()
            expect(learner.get_by_role('heading', name=classes[1-i])).to_have_count(0)
            learner.get_by_text(f'Material fictício {i}', exact=True).click()
            expect(learner.get_by_text(f'Texto privado de teste {i}.')).to_be_visible()
            assert learner.evaluate('document.documentElement.scrollWidth <= innerWidth')
            own = rpc(ctx, 'learnerOverview')
            assert [c['name'] for c in own['classes']] == [classes[i]]
            assert [m['body'] for m in own['classes'][0]['materials']] == [f'Texto privado de teste {i}.']
            for procedure in ('adminOverview','createClass','enroll','addMaterial','editMaterial','removeMaterial'):
                rpc(ctx,procedure,procedures[procedure],403)
            learner.goto(origin + '/administracao'); expect(learner.get_by_text('O seu perfil não dá acesso')).to_be_visible()
            learner.get_by_role('button', name='Terminar sessão').click()
            expect(learner.get_by_role('heading',name='Entrar',exact=True)).to_be_visible()
            rpc(ctx,'learnerOverview',expected=401); ctx.close()
        page.goto(origin+'/administracao')
        info=rpc(admin,'adminOverview'); material=next(m for m in info['materials'] if m['title']=='Material fictício 0')
        page.get_by_text(material['title'],exact=True).click()
        page.locator('details[open]').get_by_label('Conteúdo do material a editar').fill('Texto administrativo revisto.')
        page.locator('details[open]').get_by_role('button',name='Guardar material').click()
        expect(page.get_by_text('Alterações guardadas.')).to_be_visible()
        assert next(m for m in rpc(admin,'adminOverview')['materials'] if m['id']==material['id'])['body']=='Texto administrativo revisto.'
        cid=material['classId']; extra=rpc(admin,'addMaterial',{'classId':cid,'title':'Material temporário','body':'Conteúdo para remoção'})
        rpc(admin,'removeMaterial',{'id':extra['id']});rpc(admin,'removeMaterial',{'id':extra['id']},404)
        for route in ('editMaterial','removeMaterial'):
            rpc(admin,route,{'id':uid,**({'title':'Título fictício','body':'Texto fictício'} if route=='editMaterial' else {})},404)
        backoffice(browser,admin,page)
        page.get_by_role('button', name='Terminar sessão').click()
        expect(page.get_by_role('heading',name='Entrar',exact=True)).to_be_visible()
        rpc(admin,'adminOverview',expected=401)
        print('Dois formandos isolados; logout verificado. 30 procedimentos sem sessão: 401; perfis errados: 403.', flush=True)
        browser.close()

try:
    main()
except Exception as exc:
    # Playwright call traces can include typed credentials; only report a location.
    import traceback
    frame = [f for f in traceback.extract_tb(exc.__traceback__) if f.filename == __file__][-1]
    print(f'{type(exc).__name__} em portal-e2e.py:{frame.lineno}', file=sys.stderr)
    if isinstance(exc, AssertionError) and exc.args and isinstance(exc.args[0], tuple):
        print(exc.args[0], file=sys.stderr)
    sys.exit(1)
