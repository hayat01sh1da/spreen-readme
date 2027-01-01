import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Python } from '../src/ecosystem/python.ts';
import { Workspace } from './helper.ts';

const PYPROJECT = `[project]
name = "neat-tool"
version = "1.2.0"
description = "Tidies things up."

[project.scripts]
neat = "neat_tool.cli:main"
`;

const workspace = new Workspace();

test('the project file describes the package', () => {
  workspace.write({
    'PyPI/pyproject.toml': PYPROJECT, 'PyPI/requirements.txt': 'pytest\n', '.python-version': '3.14.2\n',
  });
  const python = new Python({ repository: workspace.repository, directory: 'PyPI' });

  assert.deepEqual(
    [python.package, python.description, python.commands], ['neat-tool', 'Tidies things up.', ['neat']],
  );
  assert.deepEqual(python.environment, ['- Python 3.14.2']);
  assert.deepEqual(python.install, ['pipx install neat-tool']);
  assert.deepEqual(python.artifacts.map(([, name]) => name), ['neat_tool-1.2.0-py3-none-any.whl']);
});

test('requirements alone are no package', () => {
  workspace.write({ 'requirements.txt': 'pytest\n' });
  const python = new Python({ repository: workspace.repository, directory: '.' });

  assert.deepEqual([python.package, python.setup], ['', ['pip install -r requirements.txt']]);
});

test('Django brings its own commands', () => {
  workspace.write({ 'requirements.txt': 'Django\n', 'manage.py': '' });
  const { run, test: tests } = new Python({ repository: workspace.repository, directory: '.' });

  assert.deepEqual([run, tests], [['python manage.py runserver'], ['python manage.py test']]);
});

test('Django with pytest', () => {
  workspace.write({ 'requirements.txt': 'Django\npytest\n', 'manage.py': '' });
  const { run, test: tests } = new Python({ repository: workspace.repository, directory: '.' });

  assert.deepEqual([run, tests], [['python manage.py runserver'], ['pytest']]);
});
