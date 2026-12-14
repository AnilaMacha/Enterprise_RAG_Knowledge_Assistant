"""Import direct children of one approved Microsoft Graph drive folder."""

from main import env, httpx, ingest, parse, limit, Path


def sync():
    token = httpx.post(
        f"https://login.microsoftonline.com/{env['TENANT_ID']}/oauth2/v2.0/token",
        data={
            "client_id": env["CLIENT_ID"],
            "client_secret": env["CLIENT_SECRET"],
            "scope": "https://graph.microsoft.com/.default",
            "grant_type": "client_credentials",
        },
    )
    token.raise_for_status()
    headers = {"Authorization": "Bearer " + token.json()["access_token"]}
    base = f"https://graph.microsoft.com/v1.0/drives/{env['DRIVE_ID']}/items/"
    url = base + env["FOLDER_ID"] + "/children"
    while url:
        response = httpx.get(url, headers=headers, timeout=30)
        response.raise_for_status()
        data = response.json()
        for item in data["value"]:
            if "file" not in item or Path(item["name"]).suffix.lower() not in {
                ".pdf",
                ".docx",
                ".txt",
                ".md",
            }:
                continue
            if item["size"] > limit:
                print("Skipped oversized document", item["name"])
                continue
            file = httpx.get(
                base + item["id"] + "/content",
                headers=headers,
                follow_redirects=True,
                timeout=60,
            )
            file.raise_for_status()
            ingest(item["name"], parse(item["name"], file.content), item["webUrl"])
            print("Indexed", item["name"])
        url = data.get("@odata.nextLink")


if __name__ == "__main__":
    sync()
