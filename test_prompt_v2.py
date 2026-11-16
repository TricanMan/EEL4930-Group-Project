import json, subprocess, tempfile, unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
import full_game as f
from learning import LearningSession


def mock_cli(args,**kwargs):
    text=args[-1]
    if 'Point result:' in text:answer='OK'
    elif 'Game summary:' in text:answer='- Advance safely'
    elif 'you coach OFFENSE' in text:answer=json.dumps(dict(move_B='N',move_C='N',action='throw_C'))
    else:answer=json.dumps(dict(D1='tight_front',D2='poach_lane',D3='double_C'))
    return SimpleNamespace(stdout=json.dumps(dict(result=answer)))

class PromptTests(unittest.TestCase):
    def test_render(self):
        o,d,m,_=f.pull_setup(__import__('random').Random(1))
        for side in (0,1):
            rules,state,menu=f.render_llm_messages(o,d,side,0,3,m)
            self.assertIn('RULES',rules);self.assertIn('19 E',state);self.assertIn('Return only named-field JSON',state)
            self.assertIn('catch',state)
    def test_v2_rows_match_concrete_v1(self):
        import re,random
        o,d,m,_=f.pull_setup(random.Random(1))
        old,_=f.render_llm_prompt(o,d,0,0,3,m)
        _,state,_=f.render_llm_messages(o,d,0,0,3,m)
        for line in old.splitlines():
            match=re.match(r'([BC] \w+ -> \[.*?\]) \| ([0-9.]+) / ([0-9.]+) / ([0-9.]+)',line)
            if match:
                row=next(v for v in state.splitlines() if v.startswith(match[1]+' |'))
                values=[float(v) for v in match.groups()[1:]]
                self.assertIn('catch '+format(values[0],'.0%'),row)
                self.assertIn('drop '+format(values[1],'.0%'),row)
                self.assertIn('interception '+format(values[2],'.0%'),row)
        session=LearningSession('haiku')
        with patch('subprocess.run',side_effect=mock_cli) as call:session.request('hello')
        self.assertNotIn('--effort',call.call_args.args[0])
    def test_session_rules_effort_reset(self):
        s=LearningSession('haiku',effort='high',mode='game');s.rules='RULES sentinel'
        with patch('subprocess.run',side_effect=mock_cli) as call:
            s.request('first');s.request('second');s.reset();s.request('third')
        a,b,c=[v.args[0] for v in call.call_args_list]
        for argv in (a,b,c):self.assertEqual(argv[argv.index('--effort')+1],'high')
        self.assertIn('--session-id',a);self.assertIn('--resume',b);self.assertIn('--session-id',c)
        self.assertIn('RULES sentinel',a[-1]);self.assertNotIn('RULES sentinel',b[-1]);self.assertIn('RULES sentinel',c[-1])
        with patch('subprocess.run',side_effect=[subprocess.CalledProcessError(1,'claude'),subprocess.CalledProcessError(1,'claude'),SimpleNamespace(stdout='{"result":"OK"}')]) as call:
            s.request('recover')
        self.assertIn('RULES sentinel',call.call_args.args[0][-1]);self.assertIn('--session-id',call.call_args.args[0])
    def test_turn_and_games(self):
        with tempfile.TemporaryDirectory() as td,patch('subprocess.run',side_effect=mock_cli) as call:
            for mode in ('turn','game','run'):
                s=LearningSession('haiku',effort='medium') if mode=='run' else None
                g=f.game('LLM','Scripted',1700,None,target=2,out=Path(td)/mode,session=s,session_mode=mode,effort='medium')
                self.assertTrue(g['finished']);self.assertEqual(g['session_mode'],mode)
                if mode=='turn':
                    self.assertTrue(all('--resume' not in v.args[0] and '--session-id' not in v.args[0] for v in call.call_args_list))
                else:self.assertEqual(len(g['lessons']),int(mode=='run'))
                call.reset_mock()

_original_init=f.init_worker
def mocked_worker_init(path,args):
    # Spawn-safe: install the mock independently inside each worker process.
    f.subprocess.run=mock_cli
    _original_init(path,args)

class ParallelTests(unittest.TestCase):
    def test_game_jobs(self):
        import contextlib,io,sys
        with tempfile.TemporaryDirectory() as td:
            argv=['full_game.py','--team0','LLM','--team1','Scripted','--session-mode','game','--jobs','2','--n','2','--target','2','--effort','low','--out',td]
            with patch.object(sys,'argv',argv),patch.object(f,'init_worker',mocked_worker_init),contextlib.redirect_stdout(io.StringIO()):f.main()
            games=json.loads((Path(td)/'LLM_vs_Scripted_games.json').read_text())
            self.assertTrue(all(g['finished'] for g in games))
            self.assertNotEqual(games[0]['learning']['initial_session_id'],games[1]['learning']['initial_session_id'])
            self.assertTrue((Path(td)/'learning_curve.png').exists())
