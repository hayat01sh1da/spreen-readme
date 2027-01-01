from spreen_readme.document import Document, Section

TEXT = ('# A\n\n[b](#1-usage)\n\n## 1. Usage\n\n### 1-1. C\n\n[c](#1-1-c)\n\n'
        '```\n## code\n```\n')


def test_only_headings_outside_of_code_split_the_text() -> None:
    document = Document(TEXT)

    assert [section.heading for section in document.sections] == \
        ['## 1. Usage\n']
    assert str(document) == TEXT
    assert document.numbered


def test_links_follow_the_numbers() -> None:
    document = Document(TEXT)
    document.sections.insert(0, Section(heading='## Setup\n', body='\n'))
    document.renumber(True)

    assert str(document) == TEXT \
        .replace('## 1. ', '## 1. Setup\n\n## 2. ', 1) \
        .replace('### 1-1', '### 2-1').replace('#1-usage', '#2-usage') \
        .replace('#1-1-c', '#2-1-c')


def test_a_section_is_found_by_its_purpose() -> None:
    document = Document(TEXT)

    assert document.find('## 4. Execution') is document.sections[0]
    assert document.find('## Contact') is None


def test_unfinished_links_are_quick() -> None:
    document = Document(f'## 2. A\n\n{"](#!" * 50_000}\n')
    document.renumber(True)

    assert document.sections[0].heading == '## 1. A\n'
