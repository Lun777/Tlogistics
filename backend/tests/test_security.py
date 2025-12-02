from app.core.security import create_access_token, get_subject_from_token


def test_create_and_decode_token() -> None:
    token = create_access_token(subject=123)
    subject = get_subject_from_token(token)
    assert subject == 123
