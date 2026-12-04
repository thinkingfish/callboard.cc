"""Generate a single-use, source-checked conceptual workspace diagram.
Run: python3 illustrations/managed-workspace.py /path/to/callboard
The source path must point to a clone containing the pinned revision.
"""
from pathlib import Path
import sys, subprocess, re, html, hashlib
from PIL import ImageFont
if len(sys.argv)!=2: raise SystemExit('Usage: managed-workspace.py /path/to/callboard')
root=Path(sys.argv[1])
rev='7844e898c98b44a6aa89abf0e03b7773ed90d2ec'
def source(path): return subprocess.check_output(['git','-C',str(root),'show',f'{rev}:{path}'],text=True)
launch=source('src/launch.ts')
block=launch.split('export const BUILTIN_TEMPLATES:',1)[1].split('\n};',1)[0]
names=re.findall(r'^  (\w+): \{',block,re.M)
assert set(names)=={'pair','solo','docs'}, ('unclassified templates',names)
roles={}
for i,name in enumerate(names):
 chunk=block.split(f'  {name}: {{',1)[1].split('\n  },',1)[0]
 roles[name]=dict(re.findall(r"(author|reviewer|worker): \{ harness: '(\w+)'",chunk))
assert roles=={'pair':{'author':'claude','reviewer':'codex'},'solo':{'worker':'claude'},'docs':{'author':'codex','reviewer':'claude'}}
assert "labels: { reviewer: 'editor' }" in block
advisor_src=source('src/advisor.ts')
assert 'export function ensureAdvisor' in advisor_src and 'export function maxSessions' in advisor_src
assert 'NEVER_DELEGATED' in source('src/delegate.ts')
assert '[behavior-change]' in source('src/core/docs.ts')
W,H=1600,1700
shift=0
out=[
 '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1700" viewBox="0 0 1600 1700" role="img" aria-labelledby="title desc">',
 '<title id="title">One workspace, fully coordinated by Callboard</title>',
 '<desc id="desc">Illustrative setup with one initiative and one task per built-in template. The developer retains decisions and delegates operations to a lead agent. Callboard launches and routes work, gates delivery, and records state. A pair task has a Claude author and Codex reviewer; a docs task has a Codex author and Claude editor with behavior-change checks; a solo task has a Claude worker with no reviewer. All use the example workspace’s bound profiles. Requests for human judgment return through Callboard. A per-workspace advisor pool with shared workspace memory briefs the developer on converged changes before the PR body and answers questions in the console. An optional Linux lane restricts the files a workspace’s sessions can see.</desc>',
 '<style>@media (prefers-color-scheme: dark){.canvas{fill:#11161c;stroke:#11161c}.box-white{fill:#1a222c;stroke:#6c7b8f}.box-gray{fill:#222b36;stroke:#6c7b8f}.box-blue{fill:#1e3348;stroke:#6c7b8f}.box-green{fill:#1d3324;stroke:#5d8a6a}.box-pink{fill:#5c272c;stroke:#9f6269}.box-workspace{fill:#1a222c;stroke:#8fa0b5}.t-ink{fill:#e5e9f0}.t-muted{fill:#a8b3c2}.t-blue-muted{fill:#b8cde0}.t-pink{fill:#fce7e6}.arrow-line{stroke:#94a3b8}.arrow-head{fill:#94a3b8}}</style>',
 '<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="arrow-head" d="M0 0 L10 5 L0 10Z" fill="#475569"/></marker></defs>'
]
fontpath='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
C={'ink':'#172033','muted':'#475569','line':'#94a3b8','white':'#ffffff','gray':'#F2F2F2','green':'#CCEBC5','blue':'#B3CDE3','pink':'#FBB4AE'}
shapes=[]
def box(x,y,w,h,fill='white',stroke='#94a3b8',radius=14,cls=None):
 y += shift if y>=760 else 0
 assert 0<=x<x+w<=W and 0<=y<y+h<=H
 c=cls or ('canvas' if fill=='#f8fafc' else f'box-{fill}')
 out.append(f'<rect class="{c}" x="{x}" y="{y}" width="{w}" height="{h}" rx="{radius}" fill="{C.get(fill,fill)}" stroke="{stroke}" stroke-width="1.5"/>')
def text(x,y,s,size=20,bold=False,color='ink',width=None,anchor='start',cls=None):
 y += shift if y>=760 else 0
 font=ImageFont.truetype(fontpath.replace('.ttf','-Bold.ttf') if bold else fontpath,size)
 length=font.getlength(s)
 if width is not None: assert length<=width,(s,length,width)
 left=x-length/2 if anchor=='middle' else x
 assert left>=0 and left+length<=W and y-size>=0 and y<=H
 c=cls or f't-{color}'
 out.append(f'<text class="{c}" x="{x}" y="{y}" font-family="DejaVu Sans, sans-serif" font-size="{size}" font-weight="{700 if bold else 400}" fill="{C.get(color,color)}" text-anchor="{anchor}">{html.escape(s)}</text>')
def lines(x,y,ss,size=19,gap=28,width=420):
 for i,s in enumerate(ss):text(x,y+i*gap,s,size,width=width)
def arrow(x1,y1,x2,y2,both=False):
 assert x1==x2 or y1==y2
 out.append(f'<path class="arrow-line" d="M{x1} {y1} L{x2} {y2}" stroke="#475569" stroke-width="2" fill="none" marker-end="url(#arrow)"'+(' marker-start="url(#arrow)"' if both else '')+'/>')
box(0,0,W,H,'#f8fafc',stroke='#f8fafc',radius=0)
text(50,57,'One workspace, fully coordinated',34,True)
text(50,91,'A hypothetical setup • every built-in template represented • automatic delivery enabled',19,color='muted')
text(50,131,'CONTROL PLANE  /  Developer + lead + Callboard + records',16,True,color='muted')
box(50,150,450,190,'white');text(73,185,'Developer',25,True)
lines(73,220,['Chooses goals, roles, and accounts','Grants scoped authority to the lead','Answers questions; controls delivery','Can enter a session and hold handoffs'],18,width=405)
box(550,150,450,190,'white');text(573,185,'Lead agent',25,True)
lines(573,220,['Plans and checks work across tasks','Starts ready work under delegation','Handles delegated follow-up / cleanup','Cannot answer as the developer'],18,width=405)
box(1050,150,500,85,'blue');text(1073,183,'Persistent state · SQLite',21,True)
text(1073,213,'Assignments, handoffs, questions, events',17,width=454)
box(1050,255,500,85,'blue');text(1073,288,'Review records · Git metadata',21,True)
text(1073,318,'Attributed rounds for pair and docs tasks',17,width=454)
for x in [275,775,1300]:arrow(x,345,x,404,True)
text(295,381,'questions / decisions',15,color='muted',width=250)
text(795,381,'delegated actions',15,color='muted',width=230)
text(1320,381,'read / record',15,color='muted',width=220)
box(50,410,1500,175,'green',stroke='#71916a')
text(75,447,'CALLBOARD  /  Coordinator',27,True)
lines(75,485,['Launches verified sessions using the workspace’s profiles • predicts the next turn • routes explicit signals',
              'Sends only to an eligible idle session • respects typed holds • shows questions and blocked work',
              'Records who acted and what is pending • tracks review, follow-up, and task lifecycle'],20,gap=31,width=1440)
arrow(570,590,570,654);text(590,625,'briefings + handoff prompts',17,color='muted',width=340)
arrow(1110,654,1110,590);text(1130,625,'submit · review · done · ask',17,color='muted',width=410)
box(50,660,1500,855,'white',stroke='#64748b',cls='box-workspace')
text(75,702,'EXAMPLE WORKSPACE  /  Open-source maintenance',23,True)
text(75,735,'A workspace keeps the repositories, initiatives, agent profiles, preferences, and advisor memory for one body of work together.',18,color='muted',width=1450)
box(75,760,1450,112,'blue')
text(98,794,'Standing service: workspace advisor',22,True)
text(98,825,'Callboard sends converged pair/docs changes here → a briefing before the PR body; also answers console questions.',18,width=1380)
text(98,852,'Per-workspace pool with shared workspace memory and its own lifecycle. Advisory only: the developer keeps the decision.',17,color='muted',width=1380,cls='t-blue-muted')
shift=140
box(75,760,1450,535,'gray')
text(98,799,'Initiative: Ship a dependable service',23,True)
text(98,829,'Delivery ON · advisor ON  •  one repository shown  •  each task has its own branch and role worktrees',18,color='muted',width=1390)
xs=[100,580,1060]
items=[('pair','Task 1 · Implement retry policy','author','reviewer'),('docs','Task 2 · Explain retry policy','author','reviewer'),('solo','Task 3 · Refresh local tools','worker',None)]
label={'claude':'Claude Code','codex':'Codex'}
for x,(name,title,r1,r2) in zip(xs,items):
 box(x,855,440,415,'white')
 box(x+16,871,100,31,'pink',radius=8);text(x+28,893,name,17,True,cls='t-pink')
 text(x+20,935,title,20,True,width=400)
 box(x+20,958,400,66,'gray',radius=9)
 role1=r1.capitalize();text(x+38,986,role1+' · '+label[roles[name][r1]],19,True,width=365)
 text(x+38,1010,'Own conversation + worktree',16,color='muted',width=365)
 if r2:
  box(x+20,1040,400,66,'gray',radius=9)
  role2='Editor (reviewer)' if name=='docs' else 'Reviewer'
  text(x+38,1068,role2+' · '+label[roles[name][r2]],19,True,width=365)
  text(x+38,1092,'Separate conversation + worktree',16,color='muted',width=365)
  if name=='pair': ss=['Callboard relays submission → review', 'Findings return; revisions are reviewed', 'Convergence → advisor → PR-body approval']
  else:ss=['Same review loop, with a docs charter','Pinned sources + named reader goals','Behavior-change check + reader trials']
  lines(x+20,1145,ss,17,29,400)
 else:
  box(x+20,1040,400,66,'blue',radius=9)
  text(x+38,1068,'Completion report',19,True,width=365)
  text(x+38,1092,'callboard done → recorded outcome',16,color='muted',width=365,cls='t-blue-muted')
  lines(x+20,1145,['One worker; no reviewer or review thread','A chore with an observable result','Questions still use callboard ask'],17,29,400)
text(98,1334,'DATA PLANE  /  Authors, reviewers, editor, and worker do the work; Callboard coordinates their turns.',18,True,width=1410)
text(75,1360,'The task titles are examples. Harness assignments shown are built-in defaults; plans can override them.',16,color='muted',width=1450)
text(50,1411,'Reading the picture',18,True)
text(50,1440,'Boxes group responsibility and workspace scope. Arrows carry commands, prompts, or recorded evidence—not code ownership.',17,width=1500)
text(50,1468,'“Fully coordinated” means coordinated lifecycle with human decisions retained. An optional Linux lane restricts filesystem access.',17,width=1500)
text(50,1509,'Evidence: callboard@'+rev[:7]+' • src/launch.ts: BUILTIN_TEMPLATES • src/delegate.ts • src/advisor.ts • docs/design-m1.md',15,color='muted',width=1500)
text(50,1535,'Conceptual snapshot, 2026-12-04. Three built-in templates; custom templates not inventoried. No live workspace data used.',15,color='muted',width=1500)
out.append('</svg>')
path=Path(__file__).with_suffix('.svg');path.write_text('\n'.join(out)+'\n')
print(path,hashlib.sha256(path.read_bytes()).hexdigest())
