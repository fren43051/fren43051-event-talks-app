import xml.etree.ElementTree as ET
from flask import Flask, jsonify, render_template
from flask_cors import CORS
import requests
import html
import re

app = Flask(__name__)
CORS(app)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

NAMESPACES = {
    "atom": "http://www.w3.org/2005/Atom",
}


def clean_html(raw: str) -> str:
    """Strip HTML tags and decode entities for plain-text tweet content."""
    text = re.sub(r"<[^>]+>", " ", raw)
    text = html.unescape(text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def parse_feed(xml_text: str) -> list[dict]:
    root = ET.fromstring(xml_text)
    entries = []
    for entry in root.findall("atom:entry", NAMESPACES):
        title_el = entry.find("atom:title", NAMESPACES)
        summary_el = entry.find("atom:summary", NAMESPACES)
        content_el = entry.find("atom:content", NAMESPACES)
        updated_el = entry.find("atom:updated", NAMESPACES)
        link_el = entry.find("atom:link", NAMESPACES)
        id_el = entry.find("atom:id", NAMESPACES)

        title = title_el.text if title_el is not None else "No title"
        summary_html = (
            (summary_el.text or "") if summary_el is not None else ""
        )
        content_html = (
            (content_el.text or "") if content_el is not None else summary_html
        )
        updated = updated_el.text if updated_el is not None else ""
        link = (
            link_el.attrib.get("href", "") if link_el is not None else ""
        )
        entry_id = id_el.text if id_el is not None else ""

        plain_summary = clean_html(summary_html or content_html)

        entries.append(
            {
                "id": entry_id,
                "title": title,
                "updated": updated,
                "link": link,
                "content_html": content_html,
                "plain_summary": plain_summary[:280],
            }
        )
    return entries


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/releases")
def releases():
    try:
        resp = requests.get(FEED_URL, timeout=15)
        resp.raise_for_status()
        entries = parse_feed(resp.text)
        return jsonify({"ok": True, "entries": entries})
    except requests.RequestException as exc:
        return jsonify({"ok": False, "error": str(exc)}), 502
    except ET.ParseError as exc:
        return jsonify({"ok": False, "error": f"XML parse error: {exc}"}), 500


if __name__ == "__main__":
    app.run(debug=True, port=5000)
