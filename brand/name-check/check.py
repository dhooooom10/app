import json, re, sys, time, urllib.parse, urllib.request, socket, html
CANDS = [
 ("بقية","Baqiya",["baqiya","baqiyah","baqia"]),
 ("رشد","Rushd",["rushd","roshd","rshd"]),
 ("كفاف","Kafaf",["kafaf"]),
 ("قدها","Qaddaha",["qaddaha","gaddaha","qadha"]),
 ("متسع","Muttasa",["muttasa","mutasa","mutasaa"]),
 ("حصة","Hissa",["hissa","hessa","hisa"]),
 ("مقدار","Miqdar",["miqdar","meqdar"]),
 ("تدبير","Tadbeer",["tadbeer","tadbir"]),
 ("رفق","Rifq",["rifq","rifk"]),
 ("سعة","Saaa",["saaa","sa3a"]),
 ("حسبة","Hisba",["hisba","hesba","hasba"]),
 ("بوصلة","Bawsala",["bawsala","bosla","bawsalah"]),
 ("وعي","Waai",["waai","waei","wa3i"]),
 ("توازن","Tawazun",["tawazun","tawazon","tawazn"]),
 ("ميزانك","Mizanak",["mizanak","meezanak","mizank"]),
]
def norm(s):
    s = re.sub(r'[ً-ْـ]', '', s)
    for a,b in (('أ','ا'),('إ','ا'),('آ','ا'),('ة','ه'),('ى','ي')): s=s.replace(a,b)
    return s.lower()
def get(url):
    for i in range(3):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent":"Mozilla/5.0"}), timeout=25).read().decode('utf-8','ignore')
        except Exception as e:
            time.sleep(2)
    return ""
def appstore(term, country):
    q = urllib.parse.urlencode({"term":term,"entity":"software","country":country,"limit":50})
    t = get("https://itunes.apple.com/search?"+q)
    try: return json.loads(t)["results"]
    except Exception: return None
def play(term):
    q = urllib.parse.urlencode({"q":term,"c":"apps","hl":"ar","gl":"SA"})
    s = get("https://play.google.com/store/search?"+q)
    titles = [html.unescape(x) for x in re.findall(r'<span class="DdYX5">([^<]+)</span>', s)]
    if not titles:
        titles = [html.unescape(x) for x in re.findall(r'>([^<>]{2,60})</span>', s)]
    return titles
def hit(name, keys):
    n = norm(name)
    toks = re.split(r'[\s\-–—:|·,()]+', n)
    return any(k in toks or n.startswith(k+' ') or n == k for k in keys)
out = []
for ar, la, vars_ in CANDS:
    keys = [norm(ar)] + vars_
    rec = {"ar":ar,"la":la,"appstore":[], "play":[], "dns":{}}
    for term in (ar, la):
        for c in ("sa","ae","us"):
            res = appstore(term, c)
            if res is None: rec["appstore"].append(("ERR",term,c)); continue
            for r in res:
                if hit(r["trackName"], keys):
                    rec["appstore"].append((r["trackName"], r.get("artistName"), r.get("primaryGenreName"), c))
        for t in play(term):
            if hit(t, keys): rec["play"].append(t)
    rec["appstore"] = sorted(set(map(tuple, rec["appstore"])))
    rec["play"] = sorted(set(rec["play"]))
    for dom in (la.lower()+".com", la.lower()+".app", la.lower()+".sa", "get"+la.lower()+".com"):
        try: socket.gethostbyname(dom); rec["dns"][dom]="resolves (likely taken)"
        except Exception: rec["dns"][dom]="no DNS (possibly free)"
    out.append(rec)
    print(f"{ar} {la}: appstore={len(rec['appstore'])} play={len(rec['play'])}", flush=True)
json.dump(out, open(sys.argv[1], "w"), ensure_ascii=False, indent=1)
