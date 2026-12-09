"""Render both public pages from the shared archive and curated show profile."""
import html
import json
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'


def load(path):
    return json.loads(path.read_text(encoding='utf-8'))


def headline_html(text):
    """Keep sentence punctuation with its sentence; escape copy before adding breaks."""
    lines = []
    start = 0
    for boundary in re.finditer(r'(?:[。！？!?]+|(?<!\d)\.(?=\s|$))[」』”’）)]*', text):
        lines.append(text[start:boundary.end()].strip())
        start = boundary.end()
    lines.append(text[start:].strip())
    return '<br>'.join(html.escape(line, quote=True) for line in lines if line)


def render():
    site = load(ROOT / 'content/site.json')
    data = load(DIST / 'files/program-data.json')
    episodes = data['episodes']
    latest = max(episodes, key=lambda e: (e['date'], float(e['episode'])))
    ids = site['latest_topics'].get(latest['id'])
    if ids:
        topics = [next(t for t in latest['topics'] if t['id'] == key) for key in ids]
    else:
        topics = [t for t in latest['topics'] if t['discoverable'] and not any(r in ['開場', '收尾', '資訊告知', '共同梗'] for r in t.get('roles', []))][:3]
    if len(topics) != 3:
        raise ValueError('The latest edition needs three substantive topic links')
    headlines = site.get('topic_headlines', {}).get(latest['id'], {})
    esc = lambda text: html.escape(str(text), quote=True)
    video = lambda start: f"https://www.youtube.com/watch?v={latest['id']}&amp;t={int(start)}s"
    time = lambda sec: f'{int(sec)//3600}:{int(sec)//60%60:02}:{int(sec)%60:02}' if sec >= 3600 else f'{int(sec)//60:02}:{int(sec)%60:02}'
    count = len(episodes)
    digits = '零一二三四五六七八九'
    count_zh = (('' if count // 10 == 1 else digits[count // 10]) + '十' + (digits[count % 10] if count % 10 else '')) if 10 <= count < 100 else str(count)
    dates = sorted(e['date'] for e in episodes if e['date'])
    date_range = f'{dates[0][:4]} 年 {int(dates[0][4:6])} 至 {int(dates[-1][4:6])} 月' if dates[0][:4] == dates[-1][:4] else f'{dates[0][:4]}.{dates[0][4:6]} 至 {dates[-1][:4]}.{dates[-1][4:6]}'
    replacements = {
        '__TAGLINE__': esc(site['tagline']), '__INTRO__': esc(site['intro']),
        '__SCHEDULE__': esc(site['schedule']),
        '__HOST_HEADING__': esc(site['host_heading']),
        '__HOST_INVITATION__': esc(site['host_invitation']),
        '__HOST_NAME__': esc(site['host_name']), '__HOST_BIO__': esc(site['host_bio']),
        '__TWITCH__': esc(site['twitch_url']), '__YOUTUBE__': esc(site['youtube_url']), '__X__': esc(site['x_url']),
        '__LATEST_EPISODE__': esc(latest['episode']),
        '__LATEST_DATE__': f"{latest['date'][:4]}.{latest['date'][4:6]}.{latest['date'][6:8]}",
        '__LATEST_HEADLINE__': esc(latest['headline']), '__LATEST_SUMMARY__': esc(latest['summary']),
        '__LATEST_VIDEO__': video(topics[0]['start']),
        '__LATEST_TOPICS__': ''.join(f'<li><a href="{video(t["start"])}" target="_blank" rel="noopener noreferrer"><span class="latest-time">{time(t["start"])}</span><span class="latest-topic-title">{headline_html(headlines.get(t["id"], t["title"]))}</span><span aria-hidden="true">↗</span></a></li>' for t in topics),
        '__COUNT__': str(count), '__COUNT_ZH__': count_zh,
        '__HOURS__': str(data['summary']['total_seconds'] // 3600),
        '__MINUTES__': str(data['summary']['total_seconds'] // 60 % 60),
        '__TOPIC_COUNT__': str(sum(len(e['topics']) for e in episodes)),
        '__EPISODE_LIST__': '、'.join('#' + e['episode'] for e in episodes),
        '__DATE_RANGE__': date_range,
        '__LOW_COVERAGE_EPISODES__': '、'.join('#' + e['episode'] for e in episodes if e['metrics']['classified_share_of_recognized_word_time'] < .80),
        '__DATA_VERSION__': esc(data['version']),
    }

    def shell(body, archive):
        prefix = '../' if archive else ''
        home = '../' if archive else './'
        archive_url = './' if archive else 'archive/'
        title = '往期回顧與數據｜木曜茶室' if archive else '木曜茶室｜氷見アイル的雜談時間'
        description = '搜尋木曜茶室往期聊過的內容，從話題時間連結開始聽，也看看聊天的節奏與常用表達。' if archive else site['intro'] + '節目時間：' + site['schedule'] + '。'
        nav = f'<a href="{home}"' + (' aria-current="page"' if not archive else '') + '>認識木曜茶室</a>'
        nav += f'<a href="{archive_url}"' + (' aria-current="page"' if archive else '') + '>往期回顧與數據</a>'
        scripts = f'<script src="{prefix}assets/navigation.js" defer></script>'
        if archive:
            scripts += '<script src="../assets/data.js" defer></script><script src="../assets/app.js" defer></script>'
        return f'''<!doctype html>
<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#303b3a"><title>{title}</title><meta name="description" content="{esc(description)}"><link rel="icon" href="{prefix}assets/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="{prefix}assets/style.css"><link rel="stylesheet" href="{prefix}assets/redesign.css">{scripts}</head>
<body data-page="{'archive' if archive else 'home'}"><a class="skip" href="#main">跳至主要內容</a><header class="site-header"><div class="header-inner"><a class="brand" href="{home}" aria-label="木曜茶室首頁"><span>木曜茶室<small>{esc(site["english_name"])}</small></span></a><nav aria-label="主要導覽">{nav}</nav><a class="header-link" href="{esc(site['twitch_url'])}" target="_blank" rel="noopener noreferrer">到 Twitch 坐坐 ↗</a></div></header>
<main id="main">{body}</main><footer><div class="container footer-inner"><a class="brand" href="{home}"><span>木曜茶室<small>WITH 氷見アイル</small></span></a><p>拿杯飲料，找個位子，一起聊聊。<br><small>節目介紹・往期回顧與數據</small></p><div class="footer-channels"><a href="{esc(site['twitch_url'])}" target="_blank" rel="noopener noreferrer">Twitch ↗</a><a href="{esc(site['youtube_url'])}" target="_blank" rel="noopener noreferrer">YouTube ↗</a></div></div></footer></body></html>'''

    home = (ROOT / 'templates/home.html').read_text(encoding='utf-8')
    archive = '''<section class="archive-intro container"><p class="eyebrow">THE CONVERSATION ARCHIVE</p><h1>以前，我們聊到哪裡了？</h1><p>先挑一段好奇的話題，再慢慢認識茶室。<br>這裡收錄 __COUNT__ 場節目的回顧、時間連結與聊天數據。</p><nav class="archive-shortcuts" aria-label="本頁內容"><a href="#discover">推薦先聽 ↓</a><a href="#archive">搜尋往期 ↓</a><a href="#numbers">看看數據 ↓</a></nav></section>''' + (ROOT / 'templates/archive_body.html').read_text(encoding='utf-8')
    for key, value in replacements.items():
        home = home.replace(key, value)
        archive = archive.replace(key, value)
    if re.search(r'__[A-Z_]+__', home + archive):
        raise ValueError('Unfilled template token')
    (DIST / 'archive').mkdir(exist_ok=True)
    (DIST / 'index.html').write_text(shell(home, False), encoding='utf-8')
    (DIST / 'archive/index.html').write_text(shell(archive, True), encoding='utf-8')
    for key in ['show_image', 'profile_image']:
        shutil.copy2(ROOT / site[key], DIST / 'assets' / site[key])
    print(f'Built homepage and archive: {count} editions; latest #{latest["episode"]}')


if __name__ == '__main__':
    render()
