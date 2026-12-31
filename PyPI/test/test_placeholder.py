from spreen_readme.placeholder import (only_placeholders, placeholder,
                                       placeholders)


def test_placeholders_are_found_in_text() -> None:
    text = f'A {placeholder("say `a_b`.")} and _TODO: open\n_TODO: b._\n'

    assert placeholders(text) == ['_TODO: say `a_b`._', '_TODO: b._']


def test_text_of_placeholders_only() -> None:
    assert only_placeholders('\n_TODO: a._\n\n_TODO: b._\n')
    assert not only_placeholders('- _TODO: a._\n')


def test_unfinished_placeholders_are_quick() -> None:
    assert placeholders('_TODO: ' * 50_000) == []
