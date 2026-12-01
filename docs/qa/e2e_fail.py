import sys, json, subprocess; sys.path.insert(0,'/tmp')
from qa_lib import *
results=[]
def step(name):
    def deco(fn):
        try: fn(); results.append((name,'PASS')); print('PASS', name)
        except Exception as e: results.append((name,'FAIL: '+str(e)[:250])); print('FAIL', name, '->', str(e)[:300])
    return deco
def sh(c): subprocess.run(['sh',c],check=False)
def db(): return json.loads(subprocess.check_output(['node','/tmp/count_orders.js','dior-sauvage']))
def type_into(d,label,text):
    el=by_label(d,label); el.click(); el.clear(); el.send_keys(text)
def has(d,t): return t in body_text(d)

sh('/tmp/stopapi.sh')
d = driver()
try:
    @step('First launch with the server DOWN and nothing saved -> "No connection" + Try again (no crash, no blank)')
    def _():
        d.get(BASE); sleep(5.5)
        click(by_label(d,'Explore'),d); sleep(3)
        t=body_text(d); assert 'No connection' in t and 'TRY AGAIN' in t.upper(), t[:300]
        shot(d,'30-error-state')

    @step('Server comes back -> Try again loads the catalogue')
    def _():
        sh('/tmp/startapi.sh')
        click(by_text(d,'Try again'),d) if False else click(by_label(d,'Try again'),d); sleep(3)
        assert has(d,'26 fragrances'), body_text(d)[:300]

    @step('Server DOWN again but a saved copy exists -> offline banner, catalogue still browsable')
    def _():
        sh('/tmp/stopapi.sh')
        d.get(BASE); sleep(6)
        click(by_label(d,'Explore'),d); sleep(3)
        t=body_text(d); assert 'saved collection' in t and '26 fragrances' in t, t[:300]
        shot(d,'31-offline-copy')

    @step('Checkout interrupted: server down at Confirm -> warning keeps the order safe')
    def _():
        sh('/tmp/startapi.sh'); d.get(BASE); sleep(6)
        click(by_label(d,'Explore'),d); sleep(2.5)
        click(by_label(d,'Add Sauvage to bag'),d); sleep(0.8)
        click(by_label(d,'Bag, 1 item'),d); sleep(1.2)
        click(by_text(d,'Checkout ·'),d); sleep(1.2)
        type_into(d,'Full name','Karim Haddad'); type_into(d,'Phone number','0661 23 45 67'); type_into(d,'City','Oran'); type_into(d,'Delivery address','5 boulevard de la Soummam, Oran')
        sh('/tmp/stopapi.sh')
        n0=db.__call__ if False else None
        click(by_label(d,'Confirm order'),d); sleep(3)
        t=body_text(d); assert 'never be placed twice' in t, t[:500]
        shot(d,'32-checkout-uncertain')

    @step('Retry after the server is back -> ONE order only, same key (no duplicate)')
    def _():
        sh('/tmp/startapi.sh')
        n0=db()
        click(by_label(d,'Confirm order'),d); sleep(4)
        n1=db(); print('orders', n0['orders'],'->', n1['orders'])
        assert n1['orders']==n0['orders']+1
        assert 'Thank you' in body_text(d)
finally:
    d.quit(); sh('/tmp/startapi.sh') if False else None
print('\nSUMMARY'); [print(('  ok   ' if r=='PASS' else '  FAIL ')+n+('' if r=='PASS' else '  <- '+r)) for n,r in results]
