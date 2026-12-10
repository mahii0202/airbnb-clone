def test_signup_login_me_logout(make_client):
    client = make_client()
    r = client.post(
        "/api/v1/auth/signup",
        json={"name": "Asha", "email": "Asha@Example.com", "password": "longpass1"},
    )
    assert r.status_code == 201
    assert r.json()["email"] == "asha@example.com"
    cookie = r.headers["set-cookie"].lower()
    assert "httponly" in cookie and "samesite=lax" in cookie
    assert client.get("/api/v1/auth/me").json()["name"] == "Asha"

    assert client.post("/api/v1/auth/logout").status_code == 204
    assert client.get("/api/v1/auth/me").status_code == 401

    again = make_client()
    ok = again.post(
        "/api/v1/auth/login", json={"email": "asha@example.com", "password": "longpass1"}
    )
    assert ok.status_code == 200


def test_wrong_password_and_duplicate_email(make_client):
    client = make_client()
    client.post(
        "/api/v1/auth/signup",
        json={"name": "Ben", "email": "ben@example.com", "password": "longpass1"},
    )
    bad = client.post(
        "/api/v1/auth/login", json={"email": "ben@example.com", "password": "wrong-pass"}
    )
    assert bad.status_code == 401 and bad.json()["error"]["code"] == "UNAUTHORIZED"
    dup = client.post(
        "/api/v1/auth/signup",
        json={"name": "Ben 2", "email": "BEN@example.com", "password": "longpass1"},
    )
    assert dup.status_code == 409 and dup.json()["error"]["code"] == "EMAIL_TAKEN"


def test_forged_token_rejected(make_client):
    client = make_client()
    client.cookies.set("session", "not-a-real-token")
    assert client.get("/api/v1/auth/me").status_code == 401


def test_validation_error_shape(make_client):
    r = make_client().post("/api/v1/auth/signup", json={"name": "", "email": "x", "password": "1"})
    body = r.json()["error"]
    assert r.status_code == 422 and body["code"] == "VALIDATION_ERROR" and body["details"]
