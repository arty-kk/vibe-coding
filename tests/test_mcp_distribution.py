import hashlib
import json
import os
import re
from pathlib import Path
import sys
import subprocess
import tempfile
import unittest
import zipfile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import package_openai_mcp as distribution


class MCPDistributionTests(unittest.TestCase):
    def test_runtime_bundle_is_reproducible_and_review_metadata_is_complete(self):
        with tempfile.TemporaryDirectory() as directory:
            first = Path(directory) / 'first.zip'
            second = Path(directory) / 'second.zip'
            video = 'https://github.com/arty-kk/vibe-coding/releases/download/v1.5.0/vibe-coding-library-demo.mp4'
            distribution.package(first, video)
            distribution.package(second, video)
            self.assertEqual(first.read_bytes(), second.read_bytes())
            with zipfile.ZipFile(first) as archive:
                self.assertIsNone(archive.testzip())
                prefix = 'vibe-coding-library/'
                self.assertEqual({prefix + name for name in distribution.FILES}, set(archive.namelist()))
                self.assertFalse(any('/hooks/' in name for name in archive.namelist()))
                portable = json.loads(archive.read(prefix + 'plugin.json'))
                codex = json.loads(archive.read(prefix + '.codex-plugin/plugin.json'))
                review = portable['extensions']['com.openai']['review']
                self.assertEqual(review, codex['extensions']['com.openai']['review'])
                self.assertEqual(5, len(review['test_cases']['positive']))
                self.assertEqual(3, len(review['test_cases']['negative']))
                self.assertFalse(review['commerce'])
                for cases in review['test_cases'].values():
                    for case in cases:
                        self.assertNotIn('calls', case)
                        self.assertTrue(case['description'])
                        self.assertTrue(case['prompt'])
                        self.assertTrue(case['expected_behavior'])
                self.assertEqual(video, review['demo_recording_url'])
                self.assertEqual(json.loads((distribution.PLUGIN/'plugin.json').read_text(encoding='utf-8'))['version'], portable['version'])
                skills = sorted((distribution.PLUGIN/'skills').glob('*/SKILL.md'))
                self.assertEqual(1, len(skills))
                self.assertEqual(distribution.SKILL, skills[0].parent.name)
                catalog = json.loads((ROOT/'plugins/vibe-coding/catalog.json').read_text(encoding='utf-8'))
                ids = {row['id'] for row in catalog['recipes']}
                for path in skills:
                    packed = archive.read(prefix + path.relative_to(distribution.PLUGIN).as_posix())
                    self.assertEqual(path.read_bytes(), packed)
                    source = packed.decode('utf-8')
                    self.assertIn(f'\nname: {path.parent.name}\n', source)
                    self.assertIn('every-new-task', path.parent.name)
                    self.assertIn('every new user task or question', source.split('---')[1])
                    self.assertIn('{"view":"catalog","query":""}', source)
                    policy = archive.read(prefix + f'skills/{distribution.SKILL}/agents/openai.yaml').decode()
                    self.assertRegex(policy, r'(?m)^  allow_implicit_invocation: true$')
                    self.assertIn(f'${distribution.SKILL} ', policy)
                    self.assertIn('get_workflow', source)
                    references = re.findall(r'`(?:id:)?([a-z]+(?:-[a-z]+)+)`', source)
                    self.assertLess(source.index('list_workflows'), source.index('search_workflows'))
                    self.assertLess(source.index('search_workflows'), source.index('get_workflow'))
                    self.assertIn('list_workflows({})', source)
                    self.assertTrue(set(references) <= ids, (path, set(references) - ids))
                self.assertEqual([prefix + f'skills/{distribution.SKILL}/SKILL.md'],
                                 [name for name in archive.namelist() if name.endswith('/SKILL.md')])
                self.assertNotRegex(portable['extensions']['com.openai']['interface']['longDescription'], r'Claude|Codex|ChatGPT')

    def test_library_metadata_matches_native_packages_and_catalog(self):
        def read(path):
            return json.loads(path.read_text(encoding='utf-8'))

        portable = read(distribution.PLUGIN/'plugin.json')
        codex = read(distribution.PLUGIN/'.codex-plugin/plugin.json')
        claude = read(distribution.PLUGIN/'.claude-plugin/plugin.json')
        listing = next(entry for entry in read(ROOT/'.claude-plugin/marketplace.json')['plugins']
                       if entry['name'] == portable['name'])
        self.assertEqual(portable['name'], 'vibe-coding-library')
        for other in (codex, claude, listing):
            self.assertEqual(other['description'], portable['description'])
        ui = portable['extensions']['com.openai']['interface']
        self.assertEqual(ui, codex['interface'])
        self.assertEqual(ui['displayName'], 'Vibe Coding Workflows')
        policy = (distribution.PLUGIN/'skills'/distribution.SKILL/'agents/openai.yaml').read_text(encoding='utf-8')
        self.assertEqual('Find workflows for any task', ui['shortDescription'])
        self.assertTrue(portable['description'].startswith(ui['shortDescription']))
        self.assertIn(f'short_description: "{ui["shortDescription"]}"', policy)
        skill = (distribution.PLUGIN/'skills'/distribution.SKILL/'SKILL.md').read_text(encoding='utf-8')
        self.assertIn(f'description: "{ui["shortDescription"]}.', skill)
        self.assertIn(f'display_name: "{ui["displayName"]}"', policy)
        catalog = read(ROOT/'plugins/vibe-coding/catalog.json')['recipes']
        translations = portable['extensions']['com.openai']['publication']['translations']
        self.assertEqual(set(translations), {'zh-CN', 'ru-RU', 'es-ES'})
        self.assertEqual(translations, codex['extensions']['com.openai']['publication']['translations'])
        for text in [ui['longDescription'], *(t['description'] for t in translations.values())]:
            self.assertIn(str(len(catalog)), text)
            self.assertIn(str(len({r['skill'] for r in catalog})), text)
        for subtitle in [ui['shortDescription'], *(t['subtitle'] for t in translations.values())]:
            self.assertTrue(0 < len(subtitle) <= 30, subtitle)

    def test_explicit_invocations_resolve_to_the_discoverable_skill(self):
        codex = '$' + distribution.SKILL
        claude = '/vibe-coding-library:' + distribution.SKILL
        examples = (ROOT/'site/site.js').read_text(encoding='utf-8')
        for command in (codex, claude):
            self.assertIn(command + r'\n', examples)
        content = json.loads((ROOT/'site/content.json').read_text(encoding='utf-8'))
        for lang, page in content.items():
            self.assertEqual(codex, page['workflowPrompt'].splitlines()[0], lang)
            self.assertEqual(claude, page['workflowPromptClaude'].splitlines()[0], lang)

    def test_video_url_cannot_contain_credentials_or_use_a_local_transport(self):
        for url in ['http://127.0.0.1/demo.mp4', 'https://user:secret@example.invalid/demo', 'https://example.invalid/a b']:
            with self.subTest(url=url), tempfile.TemporaryDirectory() as directory:
                with self.assertRaises(ValueError):
                    distribution.package(Path(directory)/'package.zip', url)

    def test_existing_listing_keeps_its_registered_mcp_url_in_both_manifests(self):
        registered = 'https://existing.example.invalid/library/mcp'
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory)/'package.zip'
            result = distribution.package(
                output, 'https://example.invalid/demo.mp4', mcp_url=registered
            )
            self.assertEqual(result['mcp_url'], registered)
            with zipfile.ZipFile(output) as archive:
                for name, transport in [('mcp.json', 'streamable-http'), ('.mcp.json', 'http')]:
                    manifest = json.loads(archive.read('vibe-coding-library/' + name))
                    self.assertEqual(manifest['mcpServers']['vibe-library'], {
                        'type': transport, 'url': registered
                    })
            with self.assertRaises(ValueError):
                distribution.package(
                    output, 'https://example.invalid/demo.mp4', force=True,
                    mcp_url='https://user:secret@example.invalid/library/mcp'
                )

    def test_marketplaces_offer_both_variants_with_consistent_source_paths(self):
        codex = json.loads((ROOT/'.agents/plugins/marketplace.json').read_text(encoding='utf-8'))
        claude = json.loads((ROOT/'.claude-plugin/marketplace.json').read_text(encoding='utf-8'))
        expected = {'vibe-coding', 'vibe-coding-library'}
        self.assertEqual(expected, {row['name'] for row in codex['plugins']})
        self.assertEqual(expected, {row['name'] for row in claude['plugins']})
        for row in claude['plugins']:
            peer = next(item for item in codex['plugins'] if item['name'] == row['name'])
            self.assertEqual(row['source'], peer['source']['path'])
            self.assertTrue((ROOT/row['source']/'plugin.json').is_file())

    def test_localized_package_builds_under_a_non_utf8_default_locale(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory)/'library.zip'
            environment = dict(os.environ, PYTHONUTF8='0', PYTHONCOERCECLOCALE='0', LC_ALL='C', LANG='C')
            result = subprocess.run([sys.executable, str(ROOT/'scripts/package_openai_mcp.py'),
                '--output', str(output), '--demo-url', 'https://example.invalid/demo.mp4'],
                env=environment, capture_output=True, text=True, encoding='utf-8')
            self.assertEqual(0, result.returncode, result.stderr)
            with zipfile.ZipFile(output) as archive:
                manifest = json.loads(archive.read('vibe-coding-library/plugin.json'))
                self.assertEqual('为任何任务查找工作流', manifest['extensions']['com.openai']['publication']['translations']['zh-CN']['subtitle'])


if __name__ == '__main__':
    unittest.main()
