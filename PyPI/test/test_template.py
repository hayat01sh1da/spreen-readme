from spreen_readme.template import Template

TEXT = ('# {{name}}\n\n## 1. Setup\n\n{{setup}}\n\n## 2. Contact\n\n'
        'Ask {{contact}}, keep ${{ secrets.TOKEN }}.\n')


def test_variables_are_filled() -> None:
    assert str(Template(TEXT).render(
        {'name': 'neat', 'setup': 'Run it.\n'})) == (
        '# neat\n\n## 1. Setup\n\nRun it.\n\n## 2. Contact\n\n'
        'Ask _TODO: contact._, keep ${{ secrets.TOKEN }}.\n')


def test_empty_sections_are_left_out() -> None:
    assert str(Template(TEXT).render(
        {'name': 'neat', 'setup': '', 'contact': 'me'})) == (
        '# neat\n\n## 1. Contact\n\nAsk me, keep ${{ secrets.TOKEN }}.\n')
