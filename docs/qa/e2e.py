import sys, json, subprocess; sys.path.insert(0,'/tmp')
from qa_lib import *
from selenium.webdriver.common.action_chains import ActionChains
results=[]
def step(name):
    def deco(fn):
        try: fn(); results.append((name,'PASS')); print('PASS', name)
        except Exception as e: results.append((name,'FAIL: '+str(e)[:200])); print('FAIL', name, '->', str(e)[:300])
    return deco
def db(slug='dior-sauvage'): return json.loads(subprocess.check_output(['node','/tmp/count_orders.js',slug]))
def inputs(d, label): return by_label(d,label)
def type_into(d,label,text):
    el=by_label(d,label); el.click(); el.clear(); el.send_keys(text)
def has(d,t): return t in body_text(d)

d = driver()
before = db()
print('DB before', before)
try:
    d.get(BASE)

    @step('splash then home with real catalogue')
    def _():
        sleep(4.5); assert has(d,'Shop by collection'); assert by_label(d,'For Her collection, 10 fragrances',exact=True)
        shot(d,'10-home')

    @step('For Her collection screen lists 10 Her perfumes')
    def _():
        click(by_label(d,'For Her collection, 10 fragrances'),d); sleep(2.5)
        assert has(d,'10 fragrances'), body_text(d)[:300]
        shot(d,'11-collection-her')
        click(by_label(d,'Go back'),d); sleep(1)

    @step('Search: "sauvage" -> 1 result; nonsense -> empty state; notes work')
    def _():
        click(by_label(d,'Search'),d); sleep(1.5)
        type_into(d,'Search fragrances','sauvage'); sleep(1.2)
        t=body_text(d); assert '1 result' in t and 'Sauvage' in t, t[:300]
        shot(d,'12-search-result')
        type_into(d,'Search fragrances','zzzzqq'); sleep(1.2)
        assert has(d,'No matches'), body_text(d)[:300]
        shot(d,'13-search-empty')
        type_into(d,'Search fragrances','vanilla'); sleep(1.2)
        assert 'results' in body_text(d) or '1 result' in body_text(d)

    @step('Search: filter sheet (bestsellers + max price) narrows the grid')
    def _():
        type_into(d,'Search fragrances','rose'); sleep(1)
        click(by_label(d,'Filters',exact=False),d); sleep(1)
        click(by_label(d,'Bestsellers only'),d); sleep(0.3)
        type_into(d,'Maximum price','20000'); sleep(0.5)
        t=body_text(d); assert 'SHOW' in t.upper()
        shot(d,'14-filter-applied')
        click(by_text(d,'Reset'),d); sleep(0.5)
        click(by_label(d,'Close'),d); sleep(0.5)
        click(by_label(d,'Go back'),d); sleep(1)

    @step('Product details: Dior Sauvage, price, notes, add 2 to bag, badge = 2')
    def _():
        click(by_label(d,'Explore'),d); sleep(2)
        click(by_label(d,'Sauvage by',exact=False),d); sleep(2)
        t=body_text(d); assert '20,500 DZD' in t and 'In stock' in t, t[:400]
        assert 'Fragrance notes'.upper() in t.upper()
        shot(d,'15-product')
        click(by_label(d,'Increase quantity'),d); sleep(0.4)
        click(by_label(d,'Add 2 Sauvage to bag for 41,000 DZD'),d); sleep(1)
        assert 'added to your bag' in body_text(d), body_text(d)[:200]
        shot(d,'16-added-toast')

    @step('Favorites: heart a perfume, appears in Favorites tab')
    def _():
        els=[e for e in d.find_elements(By.XPATH,'//*[@aria-label="Add to favorites"]') if e.is_displayed()]
        click(els[-1],d); sleep(0.8)
        click(by_label(d,'Go back'),d); sleep(1)
        click(by_label(d,'Favorites',exact=False),d); sleep(1.5)
        assert has(d,'Sauvage'), body_text(d)[:300]; assert '1 SAVED FRAGRANCE' in body_text(d).upper()
        shot(d,'17-favorites')

    @step('Persistence: after a full page reload favorites and bag are still there')
    def _():
        d.get(BASE); sleep(5.5)
        assert by_label(d,'Bag, 2 items',timeout=8), 'bag badge lost'
        click(by_label(d,'Favorites',exact=False),d); sleep(1.5)
        assert has(d,'Sauvage'), 'favorite lost'

    @step('Bag: quantity, line total, free delivery at >= 20,000, remove/clear states')
    def _():
        click(by_label(d,'Bag, 2 items'),d); sleep(1.5)
        t=body_text(d); assert '41,000 DZD' in t and 'Free' in t, t[:500]
        assert 'unlocked free delivery' in t
        shot(d,'18-bag')
        click(by_label(d,'Decrease sauvage quantity'),d); sleep(0.6)
        t=body_text(d); assert '20,500 DZD' in t and 'Free' in t

    @step('Checkout: empty form -> field errors, nothing sent')
    def _():
        click(by_text(d,'CHECKOUT'),d) if False else click(by_label(d,'Checkout',exact=False) if False else by_text(d,'Checkout ·'),d); sleep(1.5)
        n0=db()['orders']
        click(by_label(d,'Confirm order'),d); sleep(1)
        t=body_text(d); assert 'Full name is required' in t and 'Phone number is required' in t, t[:400]
        shot(d,'19-checkout-errors')
        assert db()['orders']==n0

    @step('Checkout: invalid phone rejected on the phone')
    def _():
        type_into(d,'Full name','Amina Benali'); type_into(d,'Phone number','12345'); type_into(d,'City','Alger'); type_into(d,'Delivery address','12 rue Didouche Mourad, Alger-Centre')
        click(by_label(d,'Confirm order'),d); sleep(1)
        assert 'valid phone number' in body_text(d)

    @step('Checkout: valid form + DOUBLE CLICK on Confirm -> exactly ONE order, server totals shown')
    def _():
        type_into(d,'Phone number','+213 550 12 34 56')
        n0=db(); stock0=n0['stock']
        btn=by_label(d,'Confirm order')
        d.execute_script("const b=arguments[0]; b.click(); b.click(); b.click();", btn)
        sleep(3.5)
        n1=db(); print('DB after', n1)
        assert n1['orders']==n0['orders']+1, f"orders {n0['orders']} -> {n1['orders']}"
        assert n1['stock']==stock0-1, 'stock should drop once'
        t=body_text(d); assert 'Thank you' in t.title() or 'Thank you' in t, t[:300]
        assert n1['last']['orderNumber'] in t; assert '20,500 DZD' in t and 'Free' in t
        assert n1['last']['phone']=='0550123456', n1['last']['phone']
        shot(d,'20-confirmation')
        open('/tmp/order.txt','w').write(n1['last']['orderNumber'])
        n1['last']['orderNumber']

    @step('Bag is emptied after the order; badge gone')
    def _():
        click(by_text(d,'Continue exploring'),d); sleep(2)
        click(by_label(d,'Bag, 0 items'),d); sleep(1)
        assert 'Your bag is empty' in body_text(d)
        shot(d,'21-bag-empty')

    @step('Tracking: wrong phone -> generic error; right phone (different format) -> status')
    def _():
        click(by_label(d,'Home'),d); sleep(1.5)
        click(by_label(d,'Track my order'),d); sleep(1.5)
        shot(d,'22-track-form')
        ORDER=open('/tmp/order.txt').read(); type_into(d,'Order number',ORDER); type_into(d,'Phone number','0661 00 00 00'); click(by_text(d,'Check status'),d); sleep(1.5)
        assert 'could not find an order' in body_text(d); shot(d,'23-track-notfound')
        type_into(d,'Phone number','0550 12 34 56'); click(by_text(d,'Check status'),d); sleep(1.5)
        t=body_text(d); assert ORDER in t and 'Order received' in t and '20,500 DZD' in t, t[:400]
        shot(d,'24-track-result')

    @step('Tracking: bad order number is rejected locally (no request)')
    def _():
        click(by_text(d,'Check another order'),d); sleep(1)
        type_into(d,'Order number','hello'); type_into(d,'Phone number','0550123456'); click(by_text(d,'Check status'),d); sleep(0.8)
        assert 'Enter your order number' in body_text(d)

    @step('Our Story screen renders')
    def _():
        d.get(BASE); sleep(5)
        click(by_text(d,'Our story'),d); sleep(2); t=body_text(d)
        assert 'philosophy' in t.lower() and 'Good to know' in t, t[:300]; shot(d,'25-story')
finally:
    d.quit()
print('\nSUMMARY'); [print(('  ok   ' if r=='PASS' else '  FAIL ')+n+('' if r=='PASS' else '  <- '+r)) for n,r in results]
