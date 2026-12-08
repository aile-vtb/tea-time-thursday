(() => {
  'use strict';
  const D=window.TEAROOM_DATA, $=id=>document.getElementById(id);
  if(!D)return;
  const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const tc=s=>{s=Math.floor(s);return `${Math.floor(s/3600)?Math.floor(s/3600)+':':''}${String(Math.floor(s/60)%60).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`};
  const duration=s=>`${Math.floor(s/3600)} 小時 ${Math.floor(s/60)%60} 分`;
  const date=s=>s?`${s.slice(0,4)}.${s.slice(4,6)}.${s.slice(6,8)}`:'';
  const video=(id,t=0)=>`https://www.youtube.com/watch?v=${encodeURIComponent(id)}&t=${Math.floor(t)}s`;
  const category=id=>D.categories.find(c=>c.id===id)?.name||id;
  const ext='target="_blank" rel="noopener noreferrer"';
  const format=n=>new Intl.NumberFormat('zh-TW',{maximumFractionDigits:1}).format(n);
  let active='all';
  let composing=false;
  const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/台/g,'臺');
  const needles=()=>normalize($('search').value.trim()).split(/\s+/).filter(Boolean);
  const match=text=>needles().every(q=>normalize(text).includes(q));
  const topicText=t=>`${t.title} ${(t.points||[]).join(' ')} ${t.categories.map(category).join(' ')}`;
  const topicMatch=t=>(active==='all'||t.categories.includes(active))&&match(topicText(t));
  const textHighlight=text=>{
    const raw=String(text), q=$('search').value.trim();
    if(!q||q.includes(' '))return escape(raw);
    const index=normalize(raw).indexOf(normalize(q));
    if(index<0)return escape(raw);
    return escape(raw.slice(0,index))+'<mark>'+escape(raw.slice(index,index+q.length))+'</mark>'+escape(raw.slice(index+q.length));
  };
  const picks=D.picks.map((p,i)=>{
    const ep=D.episodes.find(e=>e.id===p.video);
    return `<a class="pick" href="${video(p.video,p.start)}" ${ext} aria-label="${escape(p.title)}，第 ${ep.episode} 場，${tc(p.start)}，前往 YouTube"><div class="pick-top"><span class="category-label">${category(p.category)}</span><span class="pick-number">0${i+1}</span></div><h3>${escape(p.title)}</h3><p>${escape(p.text)}</p><div class="pick-footer"><span>#${ep.episode} · ${tc(p.start)}</span><span>先聽約 ${p.minutes} 分鐘</span><span class="pick-arrow" aria-hidden="true">↗</span></div></a>`;
  });
  $('picks').innerHTML=picks.join('');

  const counts=Object.fromEntries(D.categories.map(c=>[c.id,D.episodes.filter(e=>e.topics.some(t=>t.discoverable&&t.categories.includes(c.id))).length]));
  $('filters').innerHTML=[{id:'all',name:'全部',count:D.episodes.length},...D.categories.map(c=>({...c,count:counts[c.id]}))].map(c=>`<button class="filter" type="button" data-category="${c.id}" aria-pressed="${c.id==='all'}">${c.name}<span>${c.count}</span></button>`).join('');

  function render(){
    const query=$('search').value.trim();
    const rows=D.episodes.map(e=>{
      const eligible=e.topics.filter(t=>active==='all'||t.discoverable&&t.categories.includes(active));
      const matching=eligible.filter(topicMatch);
      const episodeMatches=active==='all'&&match(`${e.episode} ${e.headline} ${e.summary} ${e.kicker}`);
      return {e,matching,show:query?matching.length>0||episodeMatches:active==='all'||matching.length>0,episodeMatches};
    }).filter(x=>x.show);
    if($('sort').value==='oldest')rows.reverse();
    const topicCount=rows.reduce((n,x)=>n+x.matching.filter(t=>t.discoverable).length,0);
    $('result-count').textContent=query||active!=='all'?`${rows.length} 場節目 · ${topicCount} 段相符話題${query?' · 搜尋「'+query+'」':''}`:`共 ${D.episodes.length} 場節目 · 從 #${D.episodes[0].episode} 回到 #${D.episodes.at(-1).episode}`;
    $('clear-filters').hidden=!query&&active==='all';
    $('empty').hidden=rows.length>0;
    $('episodes').innerHTML=rows.map(({e,matching,episodeMatches})=>{
      const filtered=Boolean(query)||active!=='all';
      const topics=filtered&&matching.length?matching:e.topics;
      const tags=[...new Set(e.topics.filter(t=>t.discoverable).flatMap(t=>t.categories))].slice(0,4);
      const start=e.topics.find(t=>t.discoverable)?.start||0;
      const notesLabel=filtered?(matching.length?`${matching.length} 段相符內容`:'查看這場的話題'):`展開 ${e.topics.length} 段話題`;
      return `<article class="episode" id="episode-${e.episode}" aria-labelledby="heading-${e.episode}"><div class="episode-top"><span class="episode-id">#${e.episode}</span><div class="episode-meta">存檔 ${date(e.date)}<br>${duration(e.duration)}</div></div><div class="episode-body"><h3 id="heading-${e.episode}">${escape(e.headline)}</h3><p class="episode-kicker">${escape(e.kicker)}</p><p class="episode-summary">${escape(e.summary)}</p><div class="episode-tags">${tags.map(c=>`<span class="tag">${category(c)}</span>`).join('')}</div><div class="episode-links"><a href="${video(e.id,start)}" ${ext}>從主要內容開始看 ↗</a><a href="#episode-${e.episode}" class="permalink" aria-label="第 ${e.episode} 場的本頁連結">這一場的連結 #</a></div></div><details ${filtered?'open':''}><summary><span>${notesLabel}</span><span class="plus" aria-hidden="true">＋</span></summary><ol class="topic-list">${topics.map(t=>`<li class="topic"><a class="time-link" href="${video(e.id,t.start)}" ${ext} aria-label="前往 ${tc(t.start)}">${tc(t.start)}</a><div><h4><a href="${video(e.id,t.start)}" ${ext}>${textHighlight(t.title)} <span aria-hidden="true">↗</span></a></h4>${t.points?.length?`<p>${textHighlight(t.points.join(' '))}</p>`:''}<span class="topic-length">約 ${Math.max(1,Math.round((t.end-t.start)/60))} 分鐘</span></div></li>`).join('')}</ol><p class="episode-note"><b>回顧小筆記：</b>${escape(e.note)}</p></details></article>`;
    }).join('');
  }
  function reset(){active='all';$('search').value='';syncFilters();render();}
  function syncFilters(){document.querySelectorAll('[data-category]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===active)));}
  $('filters').addEventListener('click',event=>{const b=event.target.closest('[data-category]');if(!b)return;active=b.dataset.category;syncFilters();render();});
  $('search').addEventListener('compositionstart',()=>composing=true);
  $('search').addEventListener('compositionend',()=>{composing=false;render();});
  $('search').addEventListener('input',()=>{if(!composing)render();});
  $('sort').addEventListener('change',render);
  $('clear-filters').addEventListener('click',reset);
  $('empty-clear').addEventListener('click',()=>{reset();$('search').focus();});
  document.addEventListener('keydown',event=>{if(event.key==='/'&&!/input|textarea|select/i.test(event.target.tagName)&&!event.ctrlKey&&!event.metaKey&&!event.altKey){event.preventDefault();$('search').focus();}});
  render();

  $('topic-total').innerHTML=D.episodes.reduce((n,e)=>n+e.topics.length,0)+'<span>段</span>';
  const chart=D.categories.map(c=>({...c,count:D.episodes.reduce((n,e)=>n+e.topics.filter(t=>t.discoverable&&t.categories.includes(c.id)).length,0)})).sort((a,b)=>b.count-a.count);
  const max=chart[0].count;
  $('category-chart').innerHTML=chart.map(c=>`<div class="chart-row"><button class="chart-category" type="button" data-jump-category="${c.id}">${c.name}</button><div class="chart-track" aria-hidden="true"><div class="chart-fill" style="width:${c.count/max*100}%"></div></div><span class="chart-value">${c.count} 段話題</span></div>`).join('');
  $('category-chart').addEventListener('click',event=>{const b=event.target.closest('[data-jump-category]');if(!b)return;active=b.dataset.jumpCategory;$('search').value='';syncFilters();render();$('archive').scrollIntoView();});
  const rates=D.episodes.map(e=>e.metrics.host_chars_per_turn_minute);
  $('pace-range').textContent=`${Math.round(Math.min(...rates))}–${Math.round(Math.max(...rates))}`;
  $('rhythm-table').innerHTML='<thead><tr><th scope="col">場次</th><th scope="col">完整片長</th><th scope="col">整場字／分</th><th scope="col">發言時段字／分</th><th scope="col">有效字詞比例</th><th scope="col">停頓中位數</th></tr></thead><tbody>'+D.episodes.map(e=>`<tr><th scope="row"><a class="episode-jump" href="#episode-${e.episode}">#${e.episode}</a></th><td>${duration(e.duration)}</td><td>${format(e.metrics.host_chars_per_stream_minute)}</td><td>${format(e.metrics.host_chars_per_turn_minute)}</td><td>${format(e.metrics.classified_share_of_recognized_word_time*100)}%</td><td>${format(e.metrics.pause_median_seconds)} 秒</td></tr>`).join('')+'</tbody>';
  $('phrase-chart').innerHTML=D.phrases.slice(0,10).map(p=>`<div class="chart-row"><span>${escape(p.text)}</span><div class="chart-track" aria-hidden="true"><div class="chart-fill" style="width:${p.per1000/D.phrases[0].per1000*100}%"></div></div><span class="chart-value">${format(p.per1000)}／千字</span></div>`).join('');
  const tabs=[...document.querySelectorAll('[data-tab]')];
  function switchTab(tab,focus=false){tabs.forEach(b=>{const selected=b===tab;b.setAttribute('aria-selected',String(selected));b.tabIndex=selected?0:-1;$('panel-'+b.dataset.tab).hidden=!selected;});if(focus)tab.focus();}
  tabs.forEach((b,i)=>{b.addEventListener('click',()=>switchTab(b));b.addEventListener('keydown',event=>{let next;if(event.key==='ArrowRight')next=(i+1)%tabs.length;if(event.key==='ArrowLeft')next=(i+tabs.length-1)%tabs.length;if(event.key==='Home')next=0;if(event.key==='End')next=tabs.length-1;if(next!==undefined){event.preventDefault();switchTab(tabs[next],true);}});});
  function revealEpisode(){
    const hash=decodeURIComponent(location.hash.slice(1));
    if(!hash.startsWith('episode-'))return;
    const ep=hash.slice('episode-'.length);
    if(!D.episodes.some(e=>e.episode===ep))return;
    if(!$(hash)){reset();}
    const card=$(hash);if(!card)return;card.querySelector('details').open=true;card.scrollIntoView({block:'start'});
  }
  window.addEventListener('hashchange',revealEpisode);
  document.addEventListener('click',event=>{const a=event.target.closest('a[href^="#episode-"]');if(a&&location.hash===a.getAttribute('href')){event.preventDefault();revealEpisode();}});
  if(location.hash.startsWith('#episode-'))requestAnimationFrame(revealEpisode);
})();
