import { useEffect, useMemo, useRef, useState } from 'react';
import { CRAVINGS, AISLES, DEMO_SCAN } from './data.js';
import { useStore, recipesFor, levelName, uid, getRecipe, haveIt, matchInfo, guessAisle, guessPlace, eatByLabel, sameFood } from './store.js';
import * as I from './Icons.jsx';
import { useCouple, usePhoto, timeAgo, coupleApi } from './couple.js';

const Food = ({ icon, size = 44 }) => <img className="food" src={`/icons/${icon}.png`} width={size} height={size} alt="" />;
const cap = (t) => t ? t[0].toUpperCase() + t.slice(1) : t;
const cravingOf = (r) => CRAVINGS.find((c) => c.id === r.craving);
const iconOf = (r) => r.icon || cravingOf(r)?.icon || 'fridge';

export default function App() {
  const [state, update] = useStore();
  const [tab, setTab] = useState(state.pendingJoin ? 'us' : 'home');
  const [stack, setStack] = useState([]);
  const [toast, setToast] = useState('');
  const push = (v) => setStack((s) => [...s, v]);
  const pop = () => setStack((s) => s.slice(0, -1));
  const say = (t) => { setToast(t); clearTimeout(say.t); say.t = setTimeout(() => setToast(''), 2200); };

  const addToList = (items, from) => {
    update((s) => {
      const add = items.filter((i) => !s.grocery.some((g) => sameFood(g.item, i.item) && !g.checked))
        .map((i) => ({ id: uid(), item: cap(i.item), amount: i.amount || '', aisle: i.aisle || guessAisle(i.item), from: from || '', checked: false }));
      return { grocery: [...s.grocery, ...add] };
    });
    say(items.length === 1 ? `Added ${cap(items[0].item)} to your list` : `Added ${items.length} items to your list`);
  };
  const toggleSave = (id) => update((s) => ({ saved: s.saved.includes(id) ? s.saved.filter((x) => x !== id) : [...s.saved, id] }));

  const couple = useCouple(state, update);
  const ctx = { state, update, push, pop, setTab, say, addToList, toggleSave, couple };
  const top = stack[stack.length - 1];
  const left = state.grocery.filter((g) => !g.checked).length;

  return (
    <div className="phone">
      <main className="screen" key={tab}>
        {tab === 'home' && <Home {...ctx} />}
        {tab === 'fridge' && <FridgeTab {...ctx} />}
        {tab === 'recipes' && <RecipesTab {...ctx} />}
        {tab === 'grocery' && <Grocery {...ctx} />}
        {tab === 'us' && <Us {...ctx} />}
      </main>
      <nav className="tabbar">
        {[['home', 'Cravings', I.Home], ['fridge', 'Fridge', I.Fridge], ['us', 'Us', I.Heart], ['recipes', 'Recipes', I.Book], ['grocery', 'Grocery', I.List]].map(([id, label, Ic]) => (
          <button key={id} className={'tab' + (tab === id ? ' on' : '')} onClick={() => { setTab(id); setStack([]); }}>
            <span className="tab-ic"><Ic />{id === 'grocery' && left > 0 && <b className="badge">{left}</b>}{id === 'us' && couple.unseen > 0 && tab !== 'us' && <b className="badge">{couple.unseen}</b>}</span>
            <span>{label}</span>
          </button>
        ))}
      </nav>
      {stack.map((v, i) => (
        <section className="overlay" key={i} style={{ zIndex: 20 + i }}>
          {v.type === 'recipe' && <RecipeDetail {...ctx} id={v.id} />}
          {v.type === 'cooked' && <Cooked {...ctx} id={v.id} />}
          {v.type === 'scan' && <ScanResults {...ctx} scan={v} />}
          {v.type === 'settings' && <Settings {...ctx} />}
        </section>
      ))}
      {toast && <div className="toast" key={toast}>{toast}</div>}
      {top && null}
    </div>
  );
}

/* ---------------- Cravings (Home) ---------------- */
function Home({ state, update, push, setTab, toggleSave }) {
  const [sort, setSort] = useState('best');
  const craving = CRAVINGS.find((c) => c.id === state.craving) || CRAVINGS[0];
  const pages = [];
  for (let i = 0; i < CRAVINGS.length; i += 9) pages.push(CRAVINGS.slice(i, i + 9));
  let list = recipesFor(state).filter((r) => r.craving === craving.id).sort((a, b) => Math.abs(a.level - state.level) - Math.abs(b.level - state.level));
  const cookedN = list.filter((r) => state.cooked[r.id]).length;
  const savedN = list.filter((r) => state.saved.includes(r.id)).length;
  if (sort === 'cooked') list = list.filter((r) => state.cooked[r.id]);
  if (sort === 'saved') list = list.filter((r) => state.saved.includes(r.id));
  const leftovers = state.meals.filter((m) => m.servings > 0);

  return (
    <div className="pad stack16">
      <div className="row between"><h1 className="h1">What are you craving?</h1><button className="circle" aria-label="Settings" onClick={() => push({ type: 'settings' })}><I.Gear /></button></div>
      {(state.gf || state.style === 'comfort') && <div className="row gap6">{state.style === 'comfort' && <span className="tag">Better comfort food</span>}{state.gf && <span className="tag">Gluten-free</span>}</div>}
      <div className="home-top">
        <button className="fridge-tile" onClick={() => setTab('fridge')}>
          <Food icon="fridge" size={64} />
          <span>My fridge</span>
        </button>
        <div className="food-grid">
          {pages.map((p, i) => (
            <div className="food-page" key={i}>
              {p.map((c) => (
                <button key={c.id} className={'mini' + (c.id === craving.id ? ' on' : '')} onClick={() => update(() => ({ craving: c.id }))}>
                  <span className="mini-ic"><Food icon={c.icon} size={34} /></span>
                  <span className="mini-l">{c.label}</span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
      <p className="hint">Swipe for more foods →</p>

      <div className="slider">
        <div className="row between"><b>How healthy?</b><span className="muted sm">{levelName(state, state.level)}</span></div>
        <input type="range" min="1" max="3" step="1" value={state.level} onChange={(e) => update(() => ({ level: +e.target.value }))} />
      </div>

      {leftovers.length > 0 && (
        <button className="leftover-banner" onClick={() => setTab('fridge')}>
          <Food icon={leftovers[0].icon} size={36} />
          <span className="grow"><b>Eat this first: {leftovers[0].name}</b><span className="sm">{leftovers[0].servings} serving{leftovers[0].servings === 1 ? '' : 's'} · {eatByLabel(leftovers[0].eatBy)}</span></span>
          <I.Chevron size={18} />
        </button>
      )}

      <div className="row between"><h2 className="h2">{craving.label} swaps</h2></div>
      <div className="chips">
        {[['best', 'Best match'], ['cooked', `Cooked before · ${cookedN}`], ['saved', `Saved · ${savedN}`]].map(([id, l]) => (
          <button key={id} className={'chip' + (sort === id ? ' on' : '')} onClick={() => setSort(id)}>{l}</button>
        ))}
      </div>
      <div className="stack10">
        {list.length === 0 && <p className="empty">Nothing here yet. Cook or save a {craving.label.toLowerCase()} swap and it'll show up.</p>}
        {list.map((r, i) => (
          <div key={r.id} className={'swap' + (i === 0 && sort === 'best' ? ' best' : '')} onClick={() => push({ type: 'recipe', id: r.id })}>
            <span className="thumb"><Food icon={craving.icon} size={44} /></span>
            <span className="grow">
              {i === 0 && sort === 'best' && <span className="tag">Best match</span>}
              <b className="name">{r.name}</b>
              <span className="meta"><I.Clock size={13} /> {r.time} min · {levelName(state, r.level)}{state.cooked[r.id] ? ` · Cooked ${state.cooked[r.id]}×` : ''}</span>
            </span>
            <button className="icon-btn" aria-label="Save" onClick={(e) => { e.stopPropagation(); toggleSave(r.id); }}>
              <I.Bookmark filled={state.saved.includes(r.id)} size={20} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Recipe detail ---------------- */
function RecipeDetail({ state, pop, push, addToList, toggleSave, id, couple, say }) {
  const r = getRecipe(state, id);
  useEffect(() => { couple.refresh(); }, []);
  if (!r) return <div className="pad"><button className="circle" onClick={pop}><I.Back /></button><p>Recipe not found.</p></div>;
  const m = matchInfo(state.kitchen, r);
  return (
    <div className="scroll">
      <div className="detail-hero">
        <div className="row between pad-x">
          <button className="circle" onClick={pop}><I.Back /></button>
          <button className="circle" onClick={() => toggleSave(r.id)}><I.Bookmark filled={state.saved.includes(r.id)} /></button>
        </div>
        <Food icon={iconOf(r)} size={120} />
      </div>
      <div className="pad stack16">
        <div>
          <div className="row gap6">{r.source && <span className="tag dark">From TikTok</span>}{r.gf && <span className="tag">Gluten-free</span>}{state.style === 'comfort' && <span className="tag">Better comfort</span>}</div>
          <h1 className="h1">{r.name}</h1>
          <p className="muted">{r.time} min · Serves {r.servings} · {levelName(state, r.level)}{state.cooked[r.id] ? ` · Cooked ${state.cooked[r.id]}×` : ''}</p>
          {r.swapNote && <p className="note">{r.swapNote}</p>}
        </div>
        <div className="have-card">
          <b>You have {m.have} of {m.total} ingredients</b>
          <div className="bar"><i style={{ width: `${(m.have / m.total) * 100}%` }} /></div>
          {m.missing.length > 0 && (
            <button className="btn dark sm-btn" onClick={() => addToList(m.missing, 'For ' + r.name.toLowerCase())}>+ Add {m.missing.length} missing to grocery list</button>
          )}
        </div>
        <section>
          <h2 className="h2">Ingredients</h2>
          <div className="card list">
            {r.ingredients.map((i) => {
              const has = haveIt(state.kitchen, i.item);
              return (
                <div className="li" key={i.item}>
                  <span className={'dot' + (has ? ' has' : '')}>{has && <I.Check size={12} strokeWidth={3} />}</span>
                  <span className="grow"><b>{cap(i.item)}</b><span className="sm muted">{i.amount}{has ? ' · In your kitchen' : ''}</span></span>
                  {!has && <button className="mini-add" onClick={() => addToList([i], 'For ' + r.name.toLowerCase())}>+ List</button>}
                </div>
              );
            })}
          </div>
        </section>
        <section>
          <h2 className="h2">Steps</h2>
          <ol className="steps">{r.steps.map((s, i) => <li key={i}><span>{i + 1}</span><p>{s}</p></li>)}</ol>
        </section>
        <CookLog state={state} id={r.id} />
        {r.source && <a className="btn ghost" href={r.source} target="_blank" rel="noreferrer">Watch the original TikTok</a>}
        <button className="btn primary" onClick={() => push({ type: 'cooked', id: r.id })}>I cooked this!</button>
        {couple.partner && <button className="btn ghost row gap8 just-center" onClick={() => couple.call('post', { post: { type: 'invite', recipeId: r.id, recipeName: r.name, icon: iconOf(r), message: 'Cook this with me?' } }).then(() => say(`Sent to ${couple.partner.name} 💌`)).catch((e) => say(e.message))}><I.Heart size={18} /> Cook this with {couple.partner.name}</button>}
      </div>
    </div>
  );
}

/* ---------------- Cooked it! ---------------- */
function Cooked({ state, update, pop, say, id, couple }) {
  const r = getRecipe(state, id);
  const used = state.kitchen.filter((k) => r.ingredients.some((i) => sameFood(k.name, i.item)) && !/^(salt|black pepper)$/i.test(k.name));
  const [gone, setGone] = useState(() => Object.fromEntries(used.map((k) => [k.id, k.place === 'fridge'])));
  const [servings, setServings] = useState(Math.max(1, r.servings - 1));
  const [photo, setPhoto] = useState('');
  const [stars, setStars] = useState(0);
  const [again, setAgain] = useState(null);
  const [notes, setNotes] = useState('');
  const [shareIt, setShareIt] = useState(true);
  useEffect(() => { couple.refresh(); }, []);
  const camRef = useRef();
  const onPhoto = async (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) setPhoto(await shrink(f, 640, 0.7)); };
  const finish = (left) => {
    update((s) => ({
      kitchen: s.kitchen.filter((k) => !gone[k.id]),
      meals: left > 0 ? [{ id: uid(), name: r.name, icon: iconOf(r), servings: left, eatBy: Date.now() + 3 * 86400000, recipeId: r.id }, ...s.meals] : s.meals,
      cooked: { ...s.cooked, [r.id]: (s.cooked[r.id] || 0) + 1 },
      log: [{ id: uid(), recipeId: r.id, name: r.name, icon: iconOf(r), photo, stars, again, notes: notes.trim(), date: Date.now() }, ...(s.log || [])],
    }));
    if (state.couple && shareIt) {
      couple.call('post', { post: { type: 'cooked', recipeId: r.id, recipeName: r.name, icon: iconOf(r), photo, stars, again, notes: notes.trim() } })
        .then(() => say(couple.partner ? `Shared with ${couple.partner.name} 💕` : 'Shared to your space 💕')).catch(() => say('Saved, but sharing failed. Check your connection'));
    }
    say(left > 0 ? 'Saved! Leftovers are in your fridge' : 'Saved! Kitchen updated');
    pop(); pop();
  };
  return (
    <div className="scroll pad stack16 cooked">
      <button className="circle" onClick={pop}><I.Back /></button>
      <div className="center stack8">
        <button className="meal-photo" onClick={() => camRef.current.click()}>
          {photo ? <img src={photo} alt="Your meal" /> : <><Food icon={iconOf(r)} size={64} /><span className="snap-label"><I.Camera size={16} /> Add a photo of your meal</span></>}
        </button>
        <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={onPhoto} />
        <h1 className="h1">Nice, you cooked it!</h1>
        <p className="accent">{r.name}</p>
      </div>

      <section className="rate-card stack10">
        <div className="row between"><b>How was it?</b><span className="stars">{[1, 2, 3, 4, 5].map((n) => (
          <button key={n} aria-label={n + ' stars'} onClick={() => setStars(n)}><I.Star filled={n <= stars} size={26} /></button>
        ))}</span></div>
        <div className="row gap8">
          <span className="sm muted grow">Make it again?</span>
          <button className={'chip' + (again === true ? ' on' : '')} onClick={() => setAgain(true)}>Yes!</button>
          <button className={'chip' + (again === false ? ' on' : '')} onClick={() => setAgain(false)}>Nah</button>
        </div>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes for next time (more garlic, less time in the oven…)" rows="2" />
      </section>

      <section>
        <h2 className="h3">Used from My kitchen</h2>
        {used.length === 0 && <p className="empty">None of this recipe's ingredients were in My kitchen.</p>}
        {used.length > 0 && (
          <div className="card list">
            {used.map((k) => (
              <button className="li" key={k.id} onClick={() => setGone((g) => ({ ...g, [k.id]: !g[k.id] }))}>
                <span className="grow left"><b className={gone[k.id] ? 'strike' : ''}>{k.name}</b><span className="sm muted">{gone[k.id] ? 'All used, will be removed' : 'Still have some'}</span></span>
                <span className="pill">{gone[k.id] ? 'Used up' : 'Keep'}</span>
              </button>
            ))}
          </div>
        )}
        <p className="hint">Tap an item to switch between used up and keep.</p>
      </section>
      <div className="center accent sm row gap6 just-center"><I.ArrowDown size={16} /> turns into a meal in your fridge</div>
      <div className="meal-card">
        <span className="thumb white">{photo ? <img className="thumb-img" src={photo} alt="" /> : <Food icon={iconOf(r)} size={40} />}</span>
        <span className="grow"><b>{r.name}</b><span className="accent sm">Leftovers · {servings} serving{servings === 1 ? '' : 's'}</span><span className="pill">Eat by {new Date(Date.now() + 3 * 86400000).toLocaleDateString(undefined, { weekday: 'short' })}</span></span>
        <span className="stepper">
          <button onClick={() => setServings((s) => Math.max(1, s - 1))}>−</button><b>{servings}</b><button onClick={() => setServings((s) => s + 1)}>+</button>
        </span>
      </div>
      {state.couple && (
        <button className="option" onClick={() => setShareIt(!shareIt)}>
          <span className="grow left"><b>Share with {couple.partner ? couple.partner.name : 'your space'}</b><span className="sm muted">Your photo, stars and notes go to your shared feed.</span></span>
          <span className={'switch' + (shareIt ? ' on' : '')}><i /></span>
        </button>
      )}
      <button className="btn dark" onClick={() => finish(servings)}>Save and update My kitchen</button>
      <button className="link-btn" onClick={() => finish(0)}>Didn't make leftovers</button>
    </div>
  );
}

const StarsRow = ({ n, size = 13 }) => <span className="stars-sm">{[1, 2, 3, 4, 5].map((i) => <I.Star key={i} filled={i <= n} size={size} />)}</span>;
const avgStars = (log, id) => { const xs = (log || []).filter((l) => l.recipeId === id && l.stars); return xs.length ? Math.round(xs.reduce((a, l) => a + l.stars, 0) / xs.length) : 0; };
const lastPhoto = (log, id) => (log || []).find((l) => l.recipeId === id && l.photo)?.photo;

function CookLog({ state, id }) {
  const xs = (state.log || []).filter((l) => l.recipeId === id);
  if (!xs.length) return null;
  return (
    <section className="stack8">
      <h2 className="h2">Your cooks</h2>
      {xs.map((l) => (
        <div className="cook-row" key={l.id}>
          {l.photo ? <img src={l.photo} alt="" /> : <span className="thumb"><Food icon={l.icon} size={36} /></span>}
          <span className="grow">
            <span className="row gap6">{l.stars ? <StarsRow n={l.stars} /> : null}{l.again === true && <span className="tag">Make again</span>}</span>
            <span className="sm muted">{new Date(l.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
            {l.notes && <span className="sm">{l.notes}</span>}
          </span>
        </div>
      ))}
    </section>
  );
}

/* ---------------- Settings ---------------- */
function Settings({ state, update, pop, say }) {
  const link = (style, gf) => `${location.origin}/?style=${style}&gf=${gf ? 1 : 0}`;
  const share = async (url, text) => {
    try { if (navigator.share) await navigator.share({ title: 'Healthy Cravings', text, url }); else { await navigator.clipboard.writeText(url); say('Link copied'); } } catch (e) { /* closed */ }
  };
  return (
    <div className="scroll pad stack16">
      <div className="row between"><button className="circle" onClick={pop}><I.Back /></button></div>
      <h1 className="h1">Settings</h1>
      <section className="stack8">
        <h2 className="h3">Recipe style</h2>
        {[['healthy', 'Healthy swaps', 'Lighter, balanced and super healthy versions of what you crave.'], ['comfort', 'Better comfort food', 'Still indulgent, just homemade and smarter than takeout.']].map(([id, t, d]) => (
          <button key={id} className={'option' + (state.style === id ? ' on' : '')} onClick={() => update(() => ({ style: id }))}>
            <span className="grow left"><b>{t}</b><span className="sm muted">{d}</span></span>
            <span className={'radio' + (state.style === id ? ' on' : '')} />
          </button>
        ))}
      </section>
      <section className="stack8">
        <h2 className="h3">Diet</h2>
        <button className="option" onClick={() => update((s) => ({ gf: !s.gf }))}>
          <span className="grow left"><b>Gluten-free</b><span className="sm muted">Swaps in gluten-free flour, pasta, buns, tamari and more.</span></span>
          <span className={'switch' + (state.gf ? ' on' : '')}><i /></span>
        </button>
      </section>
      <section className="stack8">
        <h2 className="h3">Share the app</h2>
        <button className="btn primary" onClick={() => share(link('comfort', false), 'Try this: better versions of comfort food 🍔')}>Send the "Better comfort food" version</button>
        <button className="btn ghost" onClick={() => share(link(state.style, state.gf), 'Healthy Cravings recipes')}>Send my version</button>
        <p className="hint">Each person's kitchen, list and cooks stay on their own phone.</p>
      </section>
    </div>
  );
}

/* ---------------- Fridge ---------------- */
function FridgeTab({ state, update, push, addToList, say }) {
  const [place, setPlace] = useState('fridge');
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef();
  const counts = { fridge: state.kitchen.filter((k) => k.place === 'fridge').length, pantry: state.kitchen.filter((k) => k.place === 'pantry').length, meals: state.meals.length };
  const canMake = useMemo(() => recipesFor(state).map((r) => ({ r, ...matchInfo(state.kitchen, r) })).filter((x) => x.have > 0).sort((a, b) => b.have / b.total - a.have / a.total).slice(0, 5), [state.kitchen, state.style, state.gf]);

  const addItem = () => {
    const name = text.trim(); if (!name) return setAdding(false);
    const p = place === 'meals' ? guessPlace(name) : place;
    update((s) => ({ kitchen: [...s.kitchen, { id: uid(), name: name[0].toUpperCase() + name.slice(1), place: p }] }));
    setText('');
  };

  const onPhoto = async (e) => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    setBusy(true);
    const photo = await shrink(file);
    let items, demo = false;
    try {
      const res = await fetch('/.netlify/functions/scan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: photo.split(',')[1] }) });
      if (!res.ok) throw new Error('scan failed');
      items = (await res.json()).items;
      if (!Array.isArray(items)) throw new Error('bad result');
    } catch (err) { items = DEMO_SCAN; demo = true; }
    setBusy(false);
    push({ type: 'scan', photo, demo, items: items.map((i) => ({ ...i, id: uid(), keep: true })) });
  };

  return (
    <div className="pad stack16">
      <div className="row between"><h1 className="h1">What's in your fridge?</h1><span className="fridge-art"><Food icon="fridge" size={50} /></span></div>
      <button className="snap" onClick={() => fileRef.current.click()} disabled={busy}>
        <span className="snap-ic"><I.Camera /></span>
        <span className="grow left"><b>{busy ? 'Looking at your photo…' : 'Snap your fridge or pantry'}</b><span className="sm">AI finds your food and sorts it for you</span></span>
        <I.Chevron size={18} />
      </button>
      <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={onPhoto} />

      <section className="stack10">
        <div className="row between"><h2 className="h2">My kitchen</h2><span className="muted sm">✓ Saved on this phone</span></div>
        <div className="seg">
          {[['fridge', 'Fridge'], ['pantry', 'Pantry'], ['meals', 'Meals']].map(([id, l]) => (
            <button key={id} className={place === id ? 'on' : ''} onClick={() => setPlace(id)}>{l} · {counts[id]}</button>
          ))}
        </div>
        {place !== 'meals' ? (
          <div className="kitchen">
            {state.kitchen.filter((k) => k.place === place).map((k) => (
              <span className="kchip" key={k.id}>
                <span onClick={() => update((s) => ({ kitchen: s.kitchen.map((x) => x.id === k.id ? { ...x, soon: !x.soon } : x) }))}>{k.name}</span>
                {k.soon && <em>use soon</em>}
                <button aria-label={'Remove ' + k.name} onClick={() => update((s) => ({ kitchen: s.kitchen.filter((x) => x.id !== k.id) }))}><I.X size={12} strokeWidth={3} /></button>
              </span>
            ))}
            {adding ? (
              <form className="add-inline" onSubmit={(e) => { e.preventDefault(); addItem(); }}>
                <input autoFocus value={text} onChange={(e) => setText(e.target.value)} onBlur={addItem} placeholder="e.g. Avocado" />
              </form>
            ) : <button className="kadd" onClick={() => setAdding(true)}>+ Add</button>}
          </div>
        ) : (
          <div className="stack10">
            {state.meals.length === 0 && <p className="empty">When you cook a recipe, your leftovers show up here as meals.</p>}
            {state.meals.map((m) => (
              <div className="meal-row" key={m.id}>
                <span className="thumb"><Food icon={m.icon} size={36} /></span>
                <span className="grow"><b>{m.name}</b><span className="sm muted">{m.servings} serving{m.servings === 1 ? '' : 's'} left · {eatByLabel(m.eatBy)}</span></span>
                <button className="mini-add" onClick={() => { update((s) => ({ meals: s.meals.map((x) => x.id === m.id ? { ...x, servings: x.servings - 1 } : x).filter((x) => x.servings > 0) })); say('Enjoy!'); }}>Ate one</button>
              </div>
            ))}
          </div>
        )}
        <p className="hint">Tap an item to mark it "use soon". Tap × when it's gone.</p>
      </section>

      <section className="stack10">
        <div className="row between"><h2 className="h2">You can make</h2><span className="muted sm">From your {state.kitchen.length} saved items</span></div>
        {canMake.length === 0 && <p className="empty">Add a few items to My kitchen and recipes will show up here.</p>}
        {canMake.map(({ r, have, total, missing }) => (
          <div className="swap" key={r.id} onClick={() => push({ type: 'recipe', id: r.id })}>
            <span className="thumb"><Food icon={iconOf(r)} size={40} /></span>
            <span className="grow"><b className="name">{r.name}</b><span className="meta">{r.time} min · Have {have} of {total}</span></span>
            {missing.length > 0 && <button className="btn dark tiny" onClick={(e) => { e.stopPropagation(); addToList(missing, 'For ' + r.name.toLowerCase()); }}>+ List</button>}
          </div>
        ))}
      </section>
    </div>
  );
}

function ScanResults({ state, update, pop, say, scan }) {
  const [items, setItems] = useState(scan.items);
  const keep = items.filter((i) => i.keep);
  const save = () => {
    update((s) => ({ kitchen: [...s.kitchen, ...keep.filter((i) => !s.kitchen.some((k) => sameFood(k.name, i.name))).map((i) => ({ id: uid(), name: i.name, place: i.place }))] }));
    say(`Saved ${keep.length} items to My kitchen`);
    pop();
  };
  const group = (place) => items.filter((i) => i.place === place);
  return (
    <div className="scroll pad stack16">
      <button className="circle" onClick={pop}><I.Back /></button>
      <img className="scan-photo" src={scan.photo} alt="Your fridge" />
      <div>
        <h1 className="h1">We found {items.length} items</h1>
        <p className="muted">{scan.demo ? 'Demo results: AI scanning turns on once the app is connected (see the setup notes).' : 'Tap to uncheck anything we got wrong, or tap the place to move it.'}</p>
      </div>
      {['fridge', 'pantry'].map((p) => (
        <section key={p} className="stack8">
          <h2 className="h3">{p === 'fridge' ? 'Fridge' : 'Pantry'} · {group(p).length}</h2>
          <div className="kitchen">
            {group(p).map((i) => (
              <span key={i.id} className={'kchip' + (i.keep ? '' : ' off') + (i.unsure ? ' unsure' : '')}>
                <span onClick={() => setItems((xs) => xs.map((x) => x.id === i.id ? { ...x, keep: !x.keep } : x))}>{i.keep ? '✓ ' : ''}{i.name}{i.unsure ? '?' : ''}</span>
                <button aria-label="Move" onClick={() => setItems((xs) => xs.map((x) => x.id === i.id ? { ...x, place: x.place === 'fridge' ? 'pantry' : 'fridge' } : x))}>⇄</button>
              </span>
            ))}
          </div>
        </section>
      ))}
      <button className="btn dark" onClick={save} disabled={!keep.length}>Save {keep.length} items to My kitchen</button>
      <button className="link-btn" onClick={pop}>Retake photo</button>
    </div>
  );
}

function shrink(file, max = 1280, q = 0.8) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = img.width * s; c.height = img.height * s;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL('image/jpeg', q));
    };
    img.src = URL.createObjectURL(file);
  });
}

/* ---------------- Recipes ---------------- */
function RecipesTab({ state, update, push, say, toggleSave }) {
  const [filter, setFilter] = useState('all');
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState('');
  const [searching, setSearching] = useState(false);
  const other = recipesFor({ ...state, style: state.style === 'comfort' ? 'healthy' : 'comfort' });
  const mine = recipesFor(state);
  const all = [...mine, ...other.filter((r) => !mine.some((m) => m.id === r.id)), ...state.tiktoks.filter((t) => t.recipe).map((t) => t.recipe)];
  const saved = all.filter((r) => state.saved.includes(r.id));
  const cooked = all.filter((r) => state.cooked[r.id]);
  let list = filter === 'cooked' ? cooked : filter === 'all' && q ? all : saved;
  if (q) list = list.filter((r) => r.name.toLowerCase().includes(q.toLowerCase()));

  const importTikTok = async (url) => {
    url = url.trim();
    if (!/tiktok\.com/.test(url)) return say('Paste a TikTok link first');
    setBusy(true);
    let entry;
    try {
      const res = await fetch('/.netlify/functions/tiktok', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) });
      if (!res.ok) throw new Error('import failed');
      const data = await res.json();
      const id = 'tt-' + uid();
      const recipe = { ...data.recipe, id, craving: data.recipe.craving || '', icon: CRAVINGS.find((c) => c.id === data.recipe.craving)?.icon || 'italian', source: url };
      recipe.ingredients = recipe.ingredients.map((i) => ({ ...i, aisle: i.aisle || guessAisle(i.item) }));
      entry = { id, url, title: recipe.name, icon: recipe.icon, level: recipe.level, recipe };
      update((s) => ({ saved: [...s.saved, id] }));
      say('Saved a healthier version');
    } catch (e) {
      entry = { id: 'tt-' + uid(), url, title: 'Saved TikTok', icon: 'italian', level: 0 };
      say('Saved the link. Healthier versions turn on once AI is connected');
    }
    update((s) => ({ tiktoks: [entry, ...s.tiktoks] }));
    setLink(''); setBusy(false);
  };
  const paste = async () => {
    if (link) return importTikTok(link);
    try { const t = await navigator.clipboard.readText(); if (t) { setLink(t); importTikTok(t); } } catch (e) { say('Paste the link into the box'); }
  };
  const openTile = (t) => (t.recipe ? push({ type: 'recipe', id: t.recipe.id }) : t.url ? window.open(t.url, '_blank') : say('This is a sample TikTok'));

  return (
    <div className="pad stack16">
      <div className="row between">
        {searching ? <input className="search" autoFocus placeholder="Search recipes" value={q} onChange={(e) => setQ(e.target.value)} /> : <h1 className="h1">My recipes</h1>}
        <button className="circle" onClick={() => { setSearching(!searching); setQ(''); }}>{searching ? <I.X /> : <I.Search />}</button>
      </div>
      <div className="chips">
        {[['all', 'All'], ['saved', `Saved · ${saved.length}`], ['cooked', `Cooked · ${cooked.length}`], ['tiktok', `TikTok · ${state.tiktoks.length}`]].map(([id, l]) => (
          <button key={id} className={'chip' + (filter === id ? ' on' : '')} onClick={() => setFilter(id)}>{l}</button>
        ))}
      </div>
      <div className="paste">
        <span className="paste-ic"><I.Link /></span>
        <span className="grow">
          <b>Saw a recipe on TikTok?</b>
          <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="Paste the link and we'll make it healthier" />
        </span>
        <button onClick={paste} disabled={busy}>{busy ? '…' : 'Paste'}</button>
      </div>

      {(filter === 'all' || filter === 'tiktok') && (
        <section className="stack10">
          <div className="row between"><h2 className="h2">Saved from TikTok</h2>{filter !== 'tiktok' && <button className="see" onClick={() => setFilter('tiktok')}>See all {state.tiktoks.length}</button>}</div>
          <div className={filter === 'tiktok' ? 'tt-grid' : 'tt-row'}>
            {state.tiktoks.map((t) => (
              <div className="tt" key={t.id} onClick={() => openTile(t)}>
                <div className="tt-thumb"><span className="tt-badge">TikTok</span><Food icon={t.icon} size={78} /><span className="tt-play"><I.Play /></span></div>
                <b>{t.title}</b>
                <span className="sm muted">{t.level ? `Made healthier · ${levelName(state, t.level)}` : 'Link saved'}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {filter !== 'tiktok' && (
        <section className="stack10">
          <h2 className="h2">{filter === 'cooked' ? 'Cooked before' : q && filter === 'all' ? 'Results' : 'Saved recipes'}</h2>
          {list.length === 0 && <p className="empty">{filter === 'cooked' ? 'Recipes you cook show up here.' : 'Tap the bookmark on any recipe to save it here.'}</p>}
          {list.map((r) => (
            <div className="swap" key={r.id} onClick={() => push({ type: 'recipe', id: r.id })}>
              <span className="thumb">{lastPhoto(state.log, r.id) ? <img className="thumb-img" src={lastPhoto(state.log, r.id)} alt="" /> : <Food icon={iconOf(r)} size={40} />}</span>
              <span className="grow"><b className="name">{r.name}</b><span className="meta">{avgStars(state.log, r.id) ? <StarsRow n={avgStars(state.log, r.id)} /> : null}{r.time} min{state.cooked[r.id] ? ` · Cooked ${state.cooked[r.id]}×` : ' · Not cooked yet'}</span></span>
              <button className="icon-btn" onClick={(e) => { e.stopPropagation(); toggleSave(r.id); }}><I.Bookmark filled={state.saved.includes(r.id)} size={20} /></button>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

/* ---------------- Grocery list ---------------- */
function Grocery({ state, update, say }) {
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState('');
  const g = state.grocery;
  const done = g.filter((x) => x.checked).length;
  const recipes = new Set(g.map((x) => x.from).filter(Boolean)).size;
  const add = (e) => {
    e.preventDefault();
    const item = text.trim(); if (!item) return;
    update((s) => ({ grocery: [...s.grocery, { id: uid(), item: item[0].toUpperCase() + item.slice(1), amount: '', aisle: guessAisle(item), from: '', checked: false }] }));
    setText('');
  };
  const share = async () => {
    const txt = 'Grocery list\n' + g.filter((x) => !x.checked).map((x) => '• ' + x.item + (x.amount ? ` (${x.amount})` : '')).join('\n');
    try { if (navigator.share) await navigator.share({ text: txt }); else { await navigator.clipboard.writeText(txt); say('List copied'); } } catch (e) { /* closed */ }
  };
  const moveToKitchen = () => {
    update((s) => ({
      kitchen: [...s.kitchen, ...s.grocery.filter((x) => x.checked && !s.kitchen.some((k) => sameFood(k.name, x.item))).map((x) => ({ id: uid(), name: x.item[0].toUpperCase() + x.item.slice(1), place: x.aisle === 'A' ? 'pantry' : 'fridge' }))],
      grocery: s.grocery.filter((x) => !x.checked),
    }));
    say('Moved to My kitchen');
  };
  return (
    <div className="pad stack16">
      <div className="row between">
        <h1 className="h1">Grocery list</h1>
        <span className="row gap8">
          <button className="circle primary" aria-label="Add item" onClick={() => setAdding(true)}><I.Plus /></button>
          <button className="circle" aria-label="Share list" onClick={share}><I.Share size={18} /></button>
        </span>
      </div>
      {adding && (
        <form className="add-row" onSubmit={add}>
          <input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Add an item, like avocados" />
          <button type="submit">Add</button>
          <button type="button" className="x" onClick={() => setAdding(false)}><I.X size={16} /></button>
        </form>
      )}
      {g.length > 0 && (
        <div className="progress">
          <div className="row between"><b>{done} of {g.length} in your cart</b><span className="sm">From {recipes} recipe{recipes === 1 ? '' : 's'}</span></div>
          <div className="bar"><i style={{ width: `${(done / g.length) * 100}%` }} /></div>
        </div>
      )}
      {g.length === 0 && !adding && (
        <div className="empty-big">
          <Food icon="american" size={70} />
          <b>Your list is empty</b>
          <p className="muted">Open a recipe and tap "Add missing to grocery list", or tap + to add something.</p>
        </div>
      )}
      {Object.entries(AISLES).map(([a, label]) => {
        const rows = g.filter((x) => x.aisle === a);
        if (!rows.length) return null;
        return (
          <section key={a} className="stack6">
            <h3 className="aisle">{label}</h3>
            <div className="card list">
              {rows.map((x) => (
                <div className="li" key={x.id}>
                  <button className={'box' + (x.checked ? ' on' : '')} onClick={() => update((s) => ({ grocery: s.grocery.map((y) => y.id === x.id ? { ...y, checked: !y.checked } : y) }))}>{x.checked && <I.Check size={14} strokeWidth={3} />}</button>
                  <span className="grow"><b className={x.checked ? 'strike' : ''}>{x.item}{x.amount ? <span className="amt"> · {x.amount}</span> : null}</b>{x.from && <span className="sm muted">{x.from}</span>}</span>
                  <button className="del" aria-label="Remove" onClick={() => update((s) => ({ grocery: s.grocery.filter((y) => y.id !== x.id) }))}><I.X size={14} /></button>
                </div>
              ))}
            </div>
          </section>
        );
      })}
      {done > 0 && <button className="btn dark" onClick={moveToKitchen}>Put {done} bought item{done === 1 ? '' : 's'} in My kitchen</button>}
    </div>
  );
}

/* ---------------- Us (couples space) ---------------- */
function Us({ state, update, push, say, couple }) {
  const [name, setName] = useState(state.myName || '');
  const [code, setCode] = useState(state.pendingJoin || '');
  const [mode, setMode] = useState(state.pendingJoin ? 'join' : '');
  const [busy, setBusy] = useState(false);
  const { feed, partner } = couple;
  useEffect(() => { if (feed) update(() => ({ lastSeen: Date.now() })); }, [feed]);
  useEffect(() => { couple.refresh(); }, []);

  const go = async (action) => {
    if (!name.trim()) return say('Add your name first');
    setBusy(true);
    try {
      const data = await coupleApi({ action, deviceId: state.deviceId, name: name.trim(), code: code.trim().toUpperCase() });
      update(() => ({ couple: { code: data.code }, myName: name.trim(), pendingJoin: null }));
    } catch (e) { say(e.message); }
    setBusy(false);
  };
  const invite = async () => {
    const url = `${location.origin}/?join=${couple.code}&style=comfort&gf=0`;
    const text = `Join our cooking space on Healthy Cravings! Code: ${couple.code}`;
    try { if (navigator.share) await navigator.share({ title: 'Cook with me', text, url }); else { await navigator.clipboard.writeText(url); say('Invite link copied'); } } catch (e) { /* closed */ }
  };

  if (!state.couple) {
    return (
      <div className="pad stack16">
        <div className="us-hero">
          <span className="us-hearts"><Food icon="italian" size={56} /><I.Heart filled size={26} /><Food icon="burgers" size={56} /></span>
          <h1 className="h1">Cook together, from anywhere</h1>
          <p className="muted">Pair with your person. Every meal you cook shows up in a shared feed with your photo, stars and notes, and you can send each other "cook this with me."</p>
        </div>
        <label className="field"><span>Your name</span><input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Drew" maxLength={30} /></label>
        {mode !== 'join' ? (
          <>
            <button className="btn primary" disabled={busy} onClick={() => go('create')}>{busy ? 'Starting…' : 'Start our space'}</button>
            <button className="btn ghost" onClick={() => setMode('join')}>I have a code</button>
          </>
        ) : (
          <>
            <label className="field"><span>Their code</span><input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="8 letters, like XVZF CAR5" maxLength={12} /></label>
            <button className="btn primary" disabled={busy} onClick={() => go('join')}>{busy ? 'Joining…' : 'Join their space'}</button>
            <button className="link-btn" onClick={() => setMode('')}>Start a new space instead</button>
          </>
        )}
        <p className="hint">Only the two of you can see your space. Anyone with your code can join until two people are in, so only send it to your person.</p>
      </div>
    );
  }

  return (
    <div className="pad stack16">
      <div className="row between">
        <div>
          <h1 className="h1">{partner ? `You & ${partner.name}` : 'Our kitchen'}</h1>
          <p className="muted sm">{partner ? 'Your shared cooking feed' : 'Waiting for your person to join'}</p>
        </div>
        <span className="avatars"><span className="av me">{(couple.me?.name || state.myName || '?')[0]}</span><span className={'av' + (partner ? '' : ' empty')}>{partner ? partner.name[0] : '?'}</span></span>
      </div>
      {couple.error && <p className="empty">{couple.error}</p>}
      {!partner && (
        <div className="invite-card stack10">
          <b>Invite your person</b>
          <p className="sm">Send them your link. Or have them open the app, tap Us, then "I have a code".</p>
          <div className="code">{couple.code}</div>
          <button className="btn dark" onClick={invite}>Send invite link</button>
          <p className="hint">The invite link opens the "Better comfort food" version with gluten-free off. They can change it in Settings.</p>
        </div>
      )}
      {!feed && !couple.error && <p className="empty">Loading your feed…</p>}
      {feed && feed.posts.length === 0 && partner && <p className="empty">Nothing here yet. Cook something and tap "I cooked this!", and it will show up here for {partner.name}.</p>}
      {feed && feed.posts.map((p) => <Post key={p.id} post={p} {...{ state, push, couple, say }} />)}
      {partner && <button className="link-btn" onClick={invite}>Code: {couple.code}</button>}
    </div>
  );
}

function Post({ post, state, push, couple, say }) {
  const photo = usePhoto(couple, post);
  const [text, setText] = useState('');
  const who = (id) => couple.feed.members.find((m) => m.id === id)?.name || 'Someone';
  const mine = post.author === state.deviceId;
  const recipe = getRecipe(state, post.recipeId);
  const send = (e) => { e.preventDefault(); if (!text.trim()) return; couple.call('comment', { postId: post.id, text }).catch((er) => say(er.message)); setText(''); };
  return (
    <article className={'post' + (post.type === 'invite' ? ' invite' : '')}>
      <header className="row gap8">
        <span className={'av sm' + (mine ? ' me' : '')}>{who(post.author)[0]}</span>
        <span className="grow"><span className="sm"><b>{mine ? 'You' : who(post.author)}</b> {post.type === 'invite' ? (mine ? 'sent a “cook this with me”' : 'wants to cook this with you') : 'cooked'}</span><span className="hint">{timeAgo(post.date)}</span></span>
      </header>
      {post.type === 'cooked' && (photo ? <img className="post-photo" src={photo} alt={post.recipeName} /> : <div className="post-photo ph"><Food icon={post.icon || 'fridge'} size={90} /></div>)}
      <button className="post-recipe" onClick={() => recipe ? push({ type: 'recipe', id: recipe.id }) : say('That recipe isn’t in your app yet')}>
        {post.type === 'invite' && <span className="thumb"><Food icon={post.icon || 'fridge'} size={40} /></span>}
        <span className="grow left"><b>{post.recipeName}</b>{post.type === 'invite' ? <span className="sm accent">{post.message || 'Cook this with me?'} Tap to open the recipe</span> : <span className="row gap6">{post.stars ? <StarsRow n={post.stars} /> : null}{post.again === true && <span className="tag">Would make again</span>}</span>}</span>
        <I.Chevron size={16} />
      </button>
      {post.notes && <p className="post-notes">“{post.notes}”</p>}
      <div className="reacts">
        {['❤️', '😋', '🔥', '👏'].map((e) => {
          const who = post.reactions[e] || [];
          return <button key={e} className={'react' + (who.includes(state.deviceId) ? ' on' : '')} onClick={() => couple.call('react', { postId: post.id, emoji: e }).catch((er) => say(er.message))}>{e}{who.length ? <span>{who.length}</span> : null}</button>;
        })}
      </div>
      {post.comments.length > 0 && <div className="comments">{post.comments.map((c) => <p key={c.id}><b>{c.author === state.deviceId ? 'You' : who(c.author)}</b> {c.text}</p>)}</div>}
      <form className="comment-box" onSubmit={send}><input value={text} onChange={(e) => setText(e.target.value)} placeholder="Say something sweet…" maxLength={300} /><button aria-label="Send"><I.Send size={16} /></button></form>
    </article>
  );
}
