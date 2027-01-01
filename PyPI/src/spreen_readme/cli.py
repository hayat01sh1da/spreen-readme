"""Command line interface behind the `readme-update` executable."""

import argparse
import os
import sys

from . import __version__
from .application import Application
from .error import SpreenReadmeError


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog='readme-update',
        description='Create README.md from the repository it documents and '
                    'keep it up to date.')
    parser.add_argument('--path', default='.', metavar='DIR',
                        help='Repository to update (default: .)')
    parser.add_argument('--template', metavar='PATH',
                        help='Template of the README at the root')
    parser.add_argument(
        '--directory-template', metavar='PATH',
        help='Template of the READMEs of the language directories')
    parser.add_argument(
        '--root-only', action='store_true',
        help='Leave the READMEs of the language directories alone')
    parser.add_argument(
        '--check', action='store_true',
        help='Change nothing; exit with 1 when a README is missing or out '
             'of date')
    parser.add_argument('--version', action='version', version=__version__)
    return parser


def _report(application: Application, check: bool) -> None:
    created, updated = ('Missing', 'Out of date') if check \
        else ('Created', 'Updated')
    for path in application.created:
        print(f'{created}: {path}')
    for path in application.updated:
        print(f'{updated}: {path}')
    if not application.changed:
        print('Every README is up to date.')
    for notice in application.notices:
        print(f'Note: {notice}')
    for path, count in application.placeholders.items():
        print(f'To fill in: {path} ({count} TODO)')


def _write_outputs(application: Application) -> None:
    """Step outputs for the workflow that runs the command."""
    path = os.environ.get('GITHUB_OUTPUT')
    if path:
        with open(path, 'a', encoding='utf-8') as file:
            file.write(f'changed={str(application.changed).lower()}\n'
                       f'placeholders='
                       f'{sum(application.placeholders.values())}\n')


def main(argv: list[str] | None = None) -> int:
    args = _build_parser().parse_args(argv)
    try:
        application = Application.run(
            path=args.path, template=args.template,
            directory_template=args.directory_template,
            root_only=args.root_only, check=args.check)
        _report(application, args.check)
        _write_outputs(application)
    except (SpreenReadmeError, OSError) as error:
        print(error, file=sys.stderr)
        return 1
    return 1 if args.check and application.changed else 0


if __name__ == '__main__':
    sys.exit(main())
