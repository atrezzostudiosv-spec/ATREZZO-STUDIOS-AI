#!/usr/bin/env python3
"""Build domain-root, noindex ATREZZO candidate from the reviewed bilingual site.
Preserves the original public/ tree, previews, motion engines, and license files.
This produces review artifacts only; it does not deploy or alter DNS.
"""
from pathlib import Path
import argparse, re, shutil
ROOT=Path(__file__).resolve().parents[1]
PUBLIC=ROOT/'public'
SOURCE=PUBLIC/'preview/v08/site'
PREFIX='/ATREZZO-STUDIOS-AI/public/'
SITE_PREFIX=PREFIX+'preview/v08/site/'
DOMAIN='https://atrezzostudios.com'
ROUTES={'es':['','diseno-web','web-express','portfolio','estudio','contacto','aviso-legal','privacidad','portfolio/the-legacy-group-dfw','portfolio/print-dept-usa','portfolio/premium-energy-solutions','portfolio/advantage-roofing-solutions','portfolio/design-in-motion','portfolio/motion-lab'],'en':['','websites','express-websites','work','studio','contact','legal','privacy','work/the-legacy-group-dfw','work/print-dept-usa','work/premium-energy-solutions','work/advantage-roofing-solutions','work/design-in-motion','work/motion-lab']}
MOTION_CSP="default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob: data:; connect-src 'self' blob:; worker-src 'self' blob:; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'none'"
def route(lang, slug): return '/'+lang+'/'+(slug+'/' if slug else '')
def build(out):
 if out.exists():raise SystemExit('Choose a new output directory; no existing files will be overwritten.')
 out.mkdir(parents=True)
 shutil.copytree(PUBLIC/'assets',out/'assets')
 shutil.copytree(PUBLIC/'preview/v07',out/'preview/v07',ignore=shutil.ignore_patterns('*.html'))
 v08=out/'preview/v08';v08.mkdir(parents=True)
 for name in ['fonts','h04.css','host-launch.js','launch-h02.css','launch-h03-motion.js','launch-h03.css','launch.css','launch-market.js','premium-energy-solutions-cover.svg','print-dept-usa-cover.svg','print-dept-website-capture.webp','the-legacy-group-cover.svg']:
  src=PUBLIC/'preview/v08'/name; dst=v08/name
  if src.is_dir():shutil.copytree(src,dst)
  elif src.is_file():shutil.copy2(src,dst)
  else:raise FileNotFoundError(src)
 shutil.copytree(SOURCE,v08/'site',ignore=shutil.ignore_patterns('*.html'))
 # Rewrite published route links only; keep asset paths and relative module structure intact.
 def rewrite(text):
  for lang in ROUTES:
   # Longest first avoids rewriting a route prefix before its full path.
   for slug in sorted(ROUTES[lang],key=len,reverse=True):
    p=route(lang,slug); text=text.replace(SITE_PREFIX+p.lstrip('/'),p)
  return text.replace(PREFIX,'/')
 for f in (out/'preview').rglob('*'):
  if f.is_file() and f.suffix in {'.css','.js','.json','.svg'}:
   text=f.read_text(encoding='utf-8'); new=rewrite(text)
   if new!=text:f.write_text(new,encoding='utf-8')
 for lang,slugs in ROUTES.items():
  other='en' if lang=='es' else 'es'
  for idx,slug in enumerate(slugs):
   source=SOURCE/lang/slug/'index.html'; text=rewrite(source.read_text())
   url=route(lang,slug);alternate=route(other,ROUTES[other][idx])
   tags=f'<link rel="canonical" href="{DOMAIN}{url}"><link rel="alternate" hreflang="{lang}" href="{DOMAIN}{url}"><link rel="alternate" hreflang="{other}" href="{DOMAIN}{alternate}">'
   text=text.replace('</title>','</title>'+tags,1)
   dest=out/lang/slug/'index.html';dest.parent.mkdir(parents=True,exist_ok=True);dest.write_text(text)
 (out/'index.html').write_text(rewrite((SOURCE/'index.html').read_text()))
 (out/'_headers').write_text('/*\n  X-Robots-Tag: noindex, nofollow\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: DENY\n  Content-Security-Policy: '+MOTION_CSP+'\n')
 (out/'robots.txt').write_text('User-agent: *\nDisallow: /\n')
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('output',type=Path);build(p.parse_args().output.resolve())
