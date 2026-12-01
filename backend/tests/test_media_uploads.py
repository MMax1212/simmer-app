"""TDD Red-phase test suite for device / camera-roll photo uploads.

Specifies the exact contract before implementation:
1. Unauthenticated uploads are rejected (HTTP 401).
2. Valid JPEG/PNG/WebP/GIF uploads persist in DB storage and return a public UUID URL (HTTP 201 / 200).
3. Spoofed non-image files (magic bytes mismatch) are rejected (HTTP 415).
4. Files larger than 2 MB are rejected (HTTP 413).
5. Returned /api/v1/media/<uuid> paths are accepted by User Profile, Community Post, and Recipe schemas.
6. Unknown media UUIDs return HTTP 404.
"""
from tests.conftest import auth_headers

TWO_MB_BYTES = 2 * 1024 * 1024
VALID_PNG_BYTES = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde"
VALID_JPEG_BYTES = b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x00\x00\x01\x00\x01\x00\x00\xff\xd9"


def test_media_upload_requires_authentication(client):
    res = client.post("/api/v1/media", files={"file": ("photo.png", VALID_PNG_BYTES, "image/png")})
    assert res.status_code == 401


def test_media_upload_and_public_retrieval(client):
    headers = auth_headers(client, email="uploader@example.com", username="uploader")
    res = client.post(
        "/api/v1/media",
        headers=headers,
        files={"file": ("burger.png", VALID_PNG_BYTES, "image/png")},
    )
    assert res.status_code == 201
    payload = res.json()
    assert payload["url"] == f"/api/v1/media/{payload['id']}"
    assert payload["content_type"] == "image/png"
    assert payload["size_bytes"] == len(VALID_PNG_BYTES)

    img_res = client.get(payload["url"])
    assert img_res.status_code == 200
    assert img_res.content == VALID_PNG_BYTES
    assert img_res.headers["content-type"] == "image/png"
    assert img_res.headers["x-content-type-options"] == "nosniff"


def test_media_upload_rejects_spoofed_non_image_files(client):
    headers = auth_headers(client, email="spoof@example.com", username="spoof")
    fake_image = b"<script>alert('xss')</script>"
    res = client.post(
        "/api/v1/media",
        headers=headers,
        files={"file": ("evil.jpg", fake_image, "image/jpeg")},
    )
    assert res.status_code == 415


def test_media_upload_rejects_oversized_file(client):
    headers = auth_headers(client, email="big@example.com", username="bigfile")
    oversized = VALID_JPEG_BYTES + (b"0" * (TWO_MB_BYTES + 10))
    res = client.post(
        "/api/v1/media",
        headers=headers,
        files={"file": ("huge.jpg", oversized, "image/jpeg")},
    )
    assert res.status_code == 413


def test_uploaded_media_works_in_profile_post_and_recipe(client):
    headers = auth_headers(client, email="chef@example.com", username="chef_media")
    upload = client.post(
        "/api/v1/media",
        headers=headers,
        files={"file": ("dish.jpg", VALID_JPEG_BYTES, "image/jpeg")},
    )
    assert upload.status_code == 201
    media_url = upload.json()["url"]

    profile_res = client.put("/api/v1/users/me", headers=headers, json={"avatar_url": media_url})
    assert profile_res.status_code == 200
    assert profile_res.json()["avatar_url"] == media_url

    post_res = client.post(
        "/api/v1/posts",
        headers=headers,
        json={"caption": "Fresh off the grill!", "image_url": media_url, "media_type": "image"},
    )
    assert post_res.status_code == 201
    assert post_res.json()["image_url"] == media_url

    recipe_res = client.post(
        "/api/v1/recipes",
        headers=headers,
        json={
            "title": "Grilled Burger",
            "image_url": media_url,
            "ingredients": [{"name": "Beef", "amount": 1, "unit": "lb"}],
            "steps": [{"step_number": 1, "instruction": "Grill the patty."}],
        },
    )
    assert recipe_res.status_code == 201
    assert recipe_res.json()["image_url"] == media_url


def test_missing_media_asset_returns_404(client):
    res = client.get("/api/v1/media/00000000-0000-0000-0000-000000000000")
    assert res.status_code == 404
