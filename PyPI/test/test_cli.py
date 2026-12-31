from pathlib import Path

import pytest
from conftest import Project

from spreen_readme import __version__
from spreen_readme.cli import main


def test_main_prints_the_version(capsys: pytest.CaptureFixture[str]) -> None:
    with pytest.raises(SystemExit) as excinfo:
        main(['--version'])

    assert 0 == excinfo.value.code
    assert f'{__version__}\n' == capsys.readouterr().out


def test_main_prints_the_help(capsys: pytest.CaptureFixture[str]) -> None:
    with pytest.raises(SystemExit) as excinfo:
        main(['--help'])

    assert 0 == excinfo.value.code
    assert 'usage: readme-update' in capsys.readouterr().out


def test_main_rejects_an_unknown_option(
        capsys: pytest.CaptureFixture[str]) -> None:
    with pytest.raises(SystemExit) as excinfo:
        main(['--nope'])

    assert 2 == excinfo.value.code
    assert 'unrecognized arguments: --nope' in capsys.readouterr().err


def test_main_outside_a_repository(
        tmp_path: Path, capsys: pytest.CaptureFixture[str]) -> None:
    assert 1 == main(['--path', str(tmp_path)])
    assert 'not a git repository' in capsys.readouterr().err


def test_main_writes_step_outputs(
        project: Project, tmp_path: Path,
        monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv('GITHUB_OUTPUT', str(tmp_path / 'output'))
    project.update()

    assert 'changed=true\nplaceholders=3\n' == \
        (tmp_path / 'output').read_text()
