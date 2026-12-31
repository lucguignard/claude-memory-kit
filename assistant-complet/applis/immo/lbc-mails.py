#!/usr/bin/env python3
# Lit les alertes Leboncoin transférées dans une boîte mail dédiée (IMAP, lecture seule)
# et tient data/leboncoin.json : une entrée par annonce, avec la date du premier mail.
# Lancé par veille-immo.js chaque matin. Les mails ne donnent ni étage, ni DPE, ni charges.
import imaplib, email, os, re, html, json, sys
from email.utils import parsedate_to_datetime

ICI = os.path.dirname(os.path.abspath(__file__))
SORTIE = os.path.join(ICI, 'data', 'leboncoin.json')
CONF = os.path.expanduser('~/.config/jarvis-mail/')

def texte(h):
    h = re.sub(r'<(style|script).*?</\1>', '', h, flags=re.S | re.I)
    t = html.unescape(re.sub(r'<[^>]+>', '\n', h)).replace('\xa0', ' ').replace(' ', ' ')
    return [l.strip() for l in t.split('\n') if l.strip()]

def nombre(s):
    return int(re.sub(r'\D', '', s)) if re.search(r'\d', s) else None

ATOUTS = re.compile(r'(Balcon|Cave|Parking|Terrasse|Dernier étage|Terrain|Jardin|Ascenseur|Piscine|Garage|Box)', re.I)

def analyser(lignes):
    """Découpe le texte en annonces : chacune commence par une ligne « 123 456 € »."""
    blocs, cur = [], None
    for l in lignes:
        if re.fullmatch(r'[\d ]+ €', l):
            cur = {'prix': nombre(l), 'lignes': []}; blocs.append(cur)
        elif cur is not None:
            if l.startswith('Voir'):
                cur = None
            else:
                cur['lignes'].append(l)
    annonces = []
    for b in blocs:
        a = {'prix': b['prix'], 'pro': False, 'extras': [], 'lieu': []}
        for l in b['lignes']:
            if '€/m' in l.replace(' ', ''):
                continue
            if l == 'Pro':
                a['pro'] = True
            elif '·' in l and re.search(r'm²', l):
                for p in [x.strip() for x in l.split('·')]:
                    if re.search(r'm²$', p) and 'surface' not in a: a['surface'] = nombre(p)
                    elif re.search(r'pièce', p): a['pieces'] = nombre(p)
                    elif re.search(r'chambre', p): a['chambres'] = nombre(p)
                    elif re.search(r'\d{5}', p): a['lieu'].append(p)
                    elif p in ('Appartement', 'Maison', 'Terrain', 'Parking'): a['type'] = p
            elif re.search(r'\b\d{5}\b', l):
                # La ligne juste avant la ville est le quartier, sauf si c'est un atout (Balcon · Cave…).
                if a['extras'] and '·' not in a['extras'][-1] and not ATOUTS.match(a['extras'][-1]):
                    a['quartier'] = a['extras'].pop()
                a['lieu'].append(l)
            elif l in ('·',) or l.startswith('Proposé') or l.startswith('Les détails'):
                continue
            elif len(a['lieu']) == 0 and len(l) < 60:
                a['extras'].append(l)
            elif len(l) < 70 and not a.get('quartier') and not ATOUTS.match(l):
                a['quartier'] = l
        annonces.append(a)
    return annonces

def main():
    try:
        u = open(CONF + 'adresse').read().strip(); p = open(CONF + 'mdp-app').read().strip().replace(' ', '')
    except OSError:
        print('lbc-mails : pas d\'accès à la boîte mail', file=sys.stderr); return
    base = {}
    try: base = json.load(open(SORTIE))
    except Exception: pass
    m = imaplib.IMAP4_SSL('imap.gmail.com'); m.login(u, p); m.select('INBOX', readonly=True)
    _, ids = m.search(None, 'FROM', 'alerte@recherche.leboncoin.fr')
    for i in ids[0].split():
        _, dat = m.fetch(i, '(BODY.PEEK[])')
        msg = email.message_from_bytes(dat[0][1])
        recu = parsedate_to_datetime(msg['Date']).astimezone().strftime('%Y-%m-%d')
        h = next((pt.get_payload(decode=True).decode(pt.get_content_charset() or 'utf-8', 'replace')
                  for pt in msg.walk() if pt.get_content_type() == 'text/html'), '')
        liens = []
        for lid in re.findall(r'leboncoin\.fr/(?:ad/[a-z_]+/|vi/)(\d+)', h):
            if lid not in liens: liens.append(lid)
        annonces = analyser(texte(h))
        if len(annonces) != len(liens):
            print(f'lbc-mails : mail du {recu} illisible ({len(annonces)} annonces, {len(liens)} liens)', file=sys.stderr); continue
        for lid, a in zip(liens, annonces):
            ville = next((x for x in a['lieu'] if re.search(r'\d{5}', x)), '')
            quartier = a.get('quartier') or next((x for x in a['lieu'] if not re.search(r'\d{5}', x)), '')
            avant = base.get(lid, {})
            base[lid] = {
                'id': 'lbc-' + lid, 'lien': f'https://www.leboncoin.fr/vi/{lid}.htm', 'type': a.get('type', ''),
                'prix': a['prix'], 'surface': a.get('surface'), 'pieces': a.get('pieces'), 'chambres': a.get('chambres'),
                'ville': ville, 'quartier': quartier, 'extras': a['extras'], 'pro': a['pro'],
                'premier_mail': avant.get('premier_mail', recu), 'dernier_mail': recu,
                'prix_initial': avant.get('prix_initial', a['prix']),
            }
    m.logout()
    os.makedirs(os.path.dirname(SORTIE), exist_ok=True)
    json.dump(base, open(SORTIE, 'w'), ensure_ascii=False, indent=1)
    print(f'lbc-mails : {len(base)} annonces Leboncoin connues')

if __name__ == '__main__':
    main()
