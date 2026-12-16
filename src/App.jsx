import { parseCaption } from './parse.js';
import { GOALS, matchesGoals, isHighProtein, isAntiInflammatory, proteinPerServing, caloriesPerServing, antiFoods } from './tags.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CRAVINGS, AISLES, DEMO_SCAN } from './data.js';
import { substitutes } from './subs.js';
import { useStore, recipesFor, allRecipes, patchRecipe, removeRecipe, levelName, uid, getRecipe, haveIt, matchInfo, guessAisle, guessPlace, eatByLabel, sameFood } from './store.js';
import * as I from './Icons.jsx';
import { useCouple, usePhoto, timeAgo, coupleApi } from './couple.js';

const Food = ({ icon, size = 44 }) => <img className="food" src={`/icons/${icon}.png`} width={size} height={size} alt="" />;
const cap = (t) => t ? t[0].toUpperCase() + t.slice(1) : t;
const cravingOf = (r) => CRAVINGS.find((c) => c.id === r.craving);
const iconOf = (r) => cravingOf(r)?.icon || r.icon || 'fridge';

export default function App() {
  const [state, update] = useStore();
  const [tab, setTab] = useState(state.pendingJoin ? 'us' : 'home');
  const [stack, setStack] = useState([]);
  const [toast, setToast] = useState('');
  const push = (v) => setStack((s) => [...s, v]);
  const pop = () => setStack((s) => s.slice(0, -1));
  const say = (t) => { setToast(t); clearTimeout(say.t); say.t = setTimeout(() => setToast(''), t.length > 40 ? 6000 : 2200); };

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
  // Send any cooked meals that were saved while offline or not connected.
  const syncing = useRef(false);
  useEffect(() => {
    if (!couple.feed || syncing.current) return;
    const pending = (state.log || []).filter((l) => l.share === 'pending');
    if (!pending.length) return;
    syncing.current = true;
    (async () => {
      const done = [];
      for (const l of pending.slice().reverse()) {
        try { await couple.call('post', { post: { type: 'cooked', recipeId: l.recipeId, recipeName: l.name, icon: l.icon, photo: l.photo, stars: l.stars, again: l.again, notes: l.notes } }); done.push(l.id); } catch (e) { break; }
      }
      if (done.length) {
        update((s) => ({ log: (s.log || []).map((l) => (done.includes(l.id) ? { ...l, share: 'sent' } : l)) }));
        say(couple.partner ? `Shared with ${couple.partner.name} 💕` : 'Shared to your space 💕');
      }
      syncing.current = false;
    })();
  }, [couple.feed, state.log]);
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
          {v.type === 'edit' && <Editor {...ctx} id={v.id} tiktok={v.tiktok} />}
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
  const [allFor, setAllFor] = useState(null);
  const craving = CRAVINGS.find((c) => c.id === state.craving) || CRAVINGS[0];
  const pages = [];
  for (let i = 0; i < CRAVINGS.length; i += 9) pages.push(CRAVINGS.slice(i, i + 9));
  const levels = state.levels || [];
  const goals = state.goals || [];
  let list = allRecipes(state).filter((r) => r.craving === craving.id)
    .filter((r) => !levels.length || levels.includes(r.level) || r.tiktok || r.mine)
    .filter((r) => matchesGoals(r, goals))
    .map((r) => ({ r, m: matchInfo(state.kitchen, r) }))
    .sort((a, b) => (b.m.total ? b.m.have / b.m.total : 0) - (a.m.total ? a.m.have / a.m.total : 0))
    .map((x) => x.r);
  const cookedN = list.filter((r) => state.cooked[r.id]).length;
  const savedN = list.filter((r) => state.saved.includes(r.id)).length;
  if (sort === 'cooked') list = list.filter((r) => state.cooked[r.id]);
  if (sort === 'saved') list = list.filter((r) => state.saved.includes(r.id));
  const leftovers = state.meals.filter((m) => m.servings > 0);
  const total = list.length;
  const showAll = allFor === craving.id || sort !== 'best';
  if (!showAll) list = list.slice(0, 5);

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

      <FilterChips state={state} update={update} />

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
        {list.length === 0 && <p className="empty">{sort === 'best' ? `No ${craving.label.toLowerCase()} recipes match those filters yet. Try turning one off.` : `Nothing here yet. Cook or save a ${craving.label.toLowerCase()} swap and it'll show up.`}</p>}
        {list.map((r, i) => (
          <div key={r.id} className={'swap' + (i === 0 && sort === 'best' ? ' best' : '')} onClick={() => push({ type: 'recipe', id: r.id })}>
            <span className="thumb"><Food icon={craving.icon} size={44} /></span>
            <span className="grow">
              {i === 0 && sort === 'best' && <span className="tag">Best match</span>}
              <b className="name">{r.name}</b>
              <span className="meta"><I.Clock size={13} /> {r.time ? `${r.time} min · ` : ''}{r.tiktok ? (r.platform || 'TikTok') : levelName(state, r.level)}{state.cooked[r.id] ? ` · Cooked ${state.cooked[r.id]}×` : ''}</span>
              <GoalTags r={r} />
            </span>
            <button className="icon-btn" aria-label="Save" onClick={(e) => { e.stopPropagation(); toggleSave(r.id); }}>
              <I.Bookmark filled={state.saved.includes(r.id)} size={20} />
            </button>
          </div>
        ))}
        {!showAll && total > 5 && <button className="btn ghost" onClick={() => setAllFor(craving.id)}>Show all {total} {craving.label.toLowerCase()} swaps</button>}
      </div>
    </div>
  );
}

/* ---------------- Filters (health level + goals) ---------------- */
function FilterChips({ state, update }) {
  const levels = state.levels || [];
  const goals = state.goals || [];
  const tog = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  return (
    <div className="stack8">
      <div className="row between"><b className="sm">Filters</b>{(levels.length > 0 || goals.length > 0) && <button className="link sm" onClick={() => update(() => ({ levels: [], goals: [] }))}>Clear</button>}</div>
      <div className="chips wrap">
        {[1, 2, 3].map((l) => (
          <button key={l} className={'chip' + (levels.includes(l) ? ' on' : '')} onClick={() => update((s) => ({ levels: tog(s.levels || [], l) }))}>{levelName(state, l)}</button>
        ))}
        {GOALS.map((g) => (
          <button key={g.id} className={'chip goal' + (goals.includes(g.id) ? ' on' : '')} onClick={() => update((s) => ({ goals: tog(s.goals || [], g.id) }))}>{g.label}</button>
        ))}
      </div>
    </div>
  );
}
function GoalTags({ r, grams }) {
  const p = isHighProtein(r), a = isAntiInflammatory(r);
  if (!p && !a) return null;
  return <span className="goal-tags">{p && <span className="gtag">High protein · {proteinPerServing(r)}g · {caloriesPerServing(r)} cal</span>}{a && <span className="gtag">Anti-inflammatory</span>}</span>;
}

/* ---------------- Recipe detail ---------------- */
function RecipeDetail({ state, update, pop, push, addToList, toggleSave, id, couple, say }) {
  const r = getRecipe(state, id);
  const [open, setOpen] = useState(null);
  const [own, setOwn] = useState('');
  useEffect(() => { couple.refresh(); }, []);
  if (!r) return <div className="pad"><button className="circle" onClick={pop}><I.Back /></button><p>Recipe not found.</p></div>;
  const m = matchInfo(state.kitchen, r);
  const antiSet = new Set(isAntiInflammatory(r) ? antiFoods(r).map((f) => f.item) : []);
  return (
    <div className="scroll">
      <div className="detail-hero">
        <div className="row between pad-x">
          <button className="circle" onClick={pop}><I.Back /></button>
          <span className="row gap8"><button className="circle" aria-label="Edit recipe" onClick={() => push({ type: 'edit', id: r.id })}><I.Pencil size={18} /></button><button className="circle" onClick={() => toggleSave(r.id)}><I.Bookmark filled={state.saved.includes(r.id)} /></button></span>
        </div>
        <Food icon={iconOf(r)} size={120} />
      </div>
      <div className="pad stack16">
        <div>
          <div className="row gap6">{r.source && r.tiktok && <span className="tag dark">From {r.platform || 'TikTok'}</span>}{r.gf && <span className="tag">Gluten-free</span>}{state.style === 'comfort' && <span className="tag">Better comfort</span>}</div>
          <h1 className="h1">{r.name}</h1>
          <p className="muted">{r.time} min · Serves {r.servings} · {levelName(state, r.level)}{state.cooked[r.id] ? ` · Cooked ${state.cooked[r.id]}×` : ''}</p>
          <GoalTags r={r} />
          {r.ingredients.length > 0 && <p className="sm muted nutri">About {caloriesPerServing(r)} cal · {proteinPerServing(r)}g protein per serving (estimate)</p>}
          {r.swapNote && <p className="note">{r.swapNote}</p>}
        </div>
        {m.total > 0 && <div className="have-card">
          <b>You have {m.have} of {m.total} ingredients</b>
          <div className="bar"><i style={{ width: `${(m.have / m.total) * 100}%` }} /></div>
          {m.missing.length > 0 && (
            <button className="btn dark sm-btn" onClick={() => addToList(m.missing, 'For ' + r.name.toLowerCase())}>+ Add {m.missing.length} missing to grocery list</button>
          )}
        </div>}
        <section>
          {isAntiInflammatory(r) && antiFoods(r).length > 0 && (
            <div className="anti-card">
              <b>Anti-inflammatory foods in this</b>
              <div className="anti-list">{antiFoods(r).map((f) => <span key={f.item} className="anti"><b>{cap(f.item)}</b><span>{f.why}</span></span>)}</div>
            </div>
          )}
          <div className="row between"><h2 className="h2">Ingredients</h2>{r.edited && <button className="see" onClick={() => { update((s) => { const e = { ...(s.edits || {}) }; delete e[r.id]; return { edits: e }; }); say('Back to the original recipe'); }}>Reset to original</button>}</div>
          {r.ingredients.length === 0 && <p className="empty">No ingredients yet. Tap the pencil at the top to add them.</p>}
          {r.ingredients.length > 0 && <p className="hint">Tap an ingredient to remove it or swap it for something else.</p>}
          <div className="card list">
            {r.ingredients.map((i, idx) => {
              const has = haveIt(state.kitchen, i.item);
              const setIngs = (ings, msg) => { update((s) => patchRecipe(s, r.id, { ingredients: ings })); setOpen(null); setOwn(''); say(msg); };
              const swap = (to) => setIngs(r.ingredients.map((x, j) => (j === idx ? { ...x, item: to, aisle: guessAisle(to), was: x.was || x.item } : x)), `Swapped in ${to}`);
              return (
                <div key={idx + i.item}>
                  <div className="li" onClick={() => setOpen(open === idx ? null : idx)}>
                    <span className={'dot' + (has ? ' has' : '')}>{has && <I.Check size={12} strokeWidth={3} />}</span>
                    <span className="grow"><b>{cap(i.item)}</b><span className="sm muted">{i.amount}{has ? ' · In your kitchen' : ''}{antiSet.has(i.item) ? ' · Anti-inflammatory' : ''}{i.was ? ` · instead of ${i.was}` : ''}</span></span>
                    {!has && <button className="mini-add" onClick={(e) => { e.stopPropagation(); addToList([i], 'For ' + r.name.toLowerCase()); }}>+ List</button>}
                  </div>
                  {open === idx && (
                    <div className="swap-panel">
                      <span className="sm muted">Swap for</span>
                      <div className="kitchen">
                        {substitutes(i.item).map((sub) => <button key={sub} className="sub-chip" onClick={() => swap(sub)}>{sub}</button>)}
                        {i.was && <button className="sub-chip" onClick={() => swap(i.was)}>↩ {i.was}</button>}
                      </div>
                      <form className="row gap6" onSubmit={(e) => { e.preventDefault(); if (own.trim()) swap(own.trim()); }}>
                        <input className="own" value={own} onChange={(e) => setOwn(e.target.value)} placeholder="Or type your own swap" />
                        <button className="mini-add">Swap</button>
                      </form>
                      <button className="remove-ing" onClick={() => setIngs(r.ingredients.filter((_, j) => j !== idx), `Removed ${i.item}`)}><I.X size={14} /> Remove from this recipe</button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
        <section>
          <h2 className="h2">Steps</h2>
          {r.steps.length === 0 && <p className="empty">No steps yet. Tap the pencil at the top to add them.</p>}
          <ol className="steps">{r.steps.map((s, i) => <li key={i}><span>{i + 1}</span><p>{s}</p></li>)}</ol>
        </section>
        <CookLog state={state} id={r.id} />
        <PartnerCooks {...{ state, push, couple, say }} recipe={r} />
        {r.source && <a className="btn ghost" href={r.source} target="_blank" rel="noreferrer">Watch the original {r.platform === 'Instagram' ? 'Instagram' : r.tiktok ? 'TikTok' : 'video'}</a>}
        <button className="btn primary" onClick={() => push({ type: 'cooked', id: r.id })}>I cooked this!</button>
        {couple.partner && <button className="btn ghost row gap8 just-center" onClick={() => couple.call('post', { post: { type: 'invite', recipeId: r.id, recipeName: r.name, icon: iconOf(r), message: 'Cook this with me?' } }).then(() => say(`Sent to ${couple.partner.name} 💌`)).catch((e) => say(e.message))}><I.Heart size={18} /> Cook this with {couple.partner.name}</button>}
        <button className="link-btn" onClick={() => { update((s) => removeRecipe(s, r.id)); say('Recipe deleted'); pop(); }}>Delete this recipe</button>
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
    const logId = uid();
    update((s) => ({
      kitchen: s.kitchen.filter((k) => !gone[k.id]),
      meals: left > 0 ? [{ id: uid(), name: r.name, icon: iconOf(r), servings: left, eatBy: Date.now() + 3 * 86400000, recipeId: r.id }, ...s.meals] : s.meals,
      cooked: { ...s.cooked, [r.id]: (s.cooked[r.id] || 0) + 1 },
      log: [{ id: logId, recipeId: r.id, name: r.name, icon: iconOf(r), photo, stars, again, notes: notes.trim(), date: Date.now(), share: shareIt ? 'pending' : 'no' }, ...(s.log || [])],
    }));
    say(left > 0 ? 'Saved! Leftovers are in your fridge' : 'Saved! Kitchen updated');
    if (shareIt && !state.couple) setTimeout(() => say('You’re not connected to your person right now. This will be shared as soon as you reconnect in Us.'), 1800);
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
      {(state.couple || state.myName) && (
        <button className="option" onClick={() => setShareIt(!shareIt)}>
          <span className="grow left"><b>Share with {couple.partner ? couple.partner.name : 'your person'}</b><span className="sm muted">{state.couple ? 'Your photo, stars and notes go to your shared feed.' : 'You’re not connected right now. It will send once you reconnect in Us.'}</span></span>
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

function PartnerCooks({ recipe, state, push, couple, say }) {
  const posts = (couple.feed?.posts || []).filter((p) => p.author !== state.deviceId && (p.recipeId === recipe.id || p.recipeName === recipe.name));
  if (!posts.length) return null;
  return (
    <section className="stack8">
      <h2 className="h2">{couple.partner ? `${couple.partner.name}’s posts` : 'Their posts'}</h2>
      {posts.map((p) => <Post key={p.id} post={p} {...{ state, push, couple, say }} />)}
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
        <h2 className="h3">Deleted recipes</h2>
        <button className="btn ghost" disabled={!(state.hidden || []).length} onClick={() => { update(() => ({ hidden: [] })); say('Recipes restored'); }}>{(state.hidden || []).length ? `Restore ${state.hidden.length} deleted recipe${state.hidden.length === 1 ? '' : 's'}` : 'No deleted recipes'}</button>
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
  const canMake = useMemo(() => allRecipes(state).filter((r) => r.ingredients.length).map((r) => ({ r, ...matchInfo(state.kitchen, r) })).filter((x) => x.have > 0).sort((a, b) => b.have / b.total - a.have / a.total).slice(0, 5), [state.kitchen, state.style, state.gf, state.custom, state.edits, state.hidden, state.tiktoks]);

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
      const res = await fetch('/api/scan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: photo.split(',')[1] }) });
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
  const [cat, setCat] = useState('');
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState('');
  const [searching, setSearching] = useState(false);
  const all = allRecipes(state);
  const counts = { saved: all.filter((r) => state.saved.includes(r.id)).length, cooked: all.filter((r) => state.cooked[r.id]).length, tiktok: all.filter((r) => r.tiktok).length, mine: all.filter((r) => r.mine).length };
  let list = all;
  if (filter === 'saved') list = list.filter((r) => state.saved.includes(r.id));
  if (filter === 'cooked') list = list.filter((r) => state.cooked[r.id]);
  if (filter === 'tiktok') list = list.filter((r) => r.tiktok);
  if (filter === 'mine') list = list.filter((r) => r.mine);
  if (cat) list = list.filter((r) => r.craving === cat);
  if ((state.levels || []).length) list = list.filter((r) => state.levels.includes(r.level) || r.tiktok || r.mine);
  list = list.filter((r) => matchesGoals(r, state.goals || []));
  if (q) list = list.filter((r) => (r.name + ' ' + r.ingredients.map((i) => i.item).join(' ')).toLowerCase().includes(q.toLowerCase()));

  const importTikTok = async (url) => {
    url = url.trim();
    const platform = /tiktok\.com/.test(url) ? 'TikTok' : /instagram\.com/.test(url) ? 'Instagram' : '';
    if (!platform) return say('Paste a TikTok or Instagram link');
    setBusy(true);
    const id = 'tt-' + uid();
    let recipe = { id, platform, name: platform + ' recipe', craving: '', time: 0, servings: 2, level: 0, ingredients: [], steps: [], source: url };
    try {
      const res = await fetch('/.netlify/functions/tiktok', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.recipe) throw new Error(data.error || (res.status === 404 ? 'the AI helper isn’t deployed' : 'error ' + res.status));
      recipe = { ...recipe, ...data.recipe, id, platform, source: url, level: 0, ingredients: (data.recipe.ingredients || []).map((i) => ({ ...i, aisle: i.aisle || guessAisle(i.item) })) };
    } catch (e) { say('Couldn’t read the recipe: ' + String(e.message).slice(0, 120)); }
    update((s) => ({ tiktoks: [{ id, url, title: recipe.name, icon: '', recipe }, ...s.tiktoks], saved: [...s.saved, id] }));
    setLink(''); setBusy(false);
    push({ type: 'edit', id, tiktok: true });
  };
  const paste = async () => {
    if (link) return importTikTok(link);
    try { const t = await navigator.clipboard.readText(); if (t) { setLink(t); importTikTok(t); } } catch (e) { say('Paste the link into the box'); }
  };
  const tts = all.filter((r) => r.tiktok);

  return (
    <div className="pad stack16">
      <div className="row between">
        {searching ? <input className="search" autoFocus placeholder="Search recipes or ingredients" value={q} onChange={(e) => setQ(e.target.value)} /> : <h1 className="h1">Recipes</h1>}
        <span className="row gap8">
          <button className="circle" onClick={() => { setSearching(!searching); setQ(''); }}>{searching ? <I.X /> : <I.Search />}</button>
          <button className="circle primary" aria-label="Add a recipe" onClick={() => push({ type: 'edit', id: null })}><I.Plus /></button>
        </span>
      </div>
      <div className="paste">
        <span className="paste-ic"><I.Link /></span>
        <span className="grow">
          <b>Saw a recipe on TikTok or Instagram?</b>
          <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="Paste the link to save the recipe" />
        </span>
        <button onClick={paste} disabled={busy}>{busy ? '…' : 'Paste'}</button>
      </div>
      <div className="chips">
        {[['all', `All · ${all.length}`], ['saved', `Saved · ${counts.saved}`], ['cooked', `Cooked · ${counts.cooked}`], ['tiktok', `Social · ${counts.tiktok}`], ['mine', `Mine · ${counts.mine}`]].map(([id, l]) => (
          <button key={id} className={'chip' + (filter === id ? ' on' : '')} onClick={() => setFilter(id)}>{l}</button>
        ))}
      </div>
      <div className="cat-row">
        <button className={'cat' + (!cat ? ' on' : '')} onClick={() => setCat('')}><span className="cat-ic all">All</span><span>All foods</span></button>
        {CRAVINGS.map((c) => (
          <button key={c.id} className={'cat' + (cat === c.id ? ' on' : '')} onClick={() => setCat(cat === c.id ? '' : c.id)}><span className="cat-ic"><Food icon={c.icon} size={28} /></span><span>{c.label}</span></button>
        ))}
      </div>
      <FilterChips state={state} update={update} />

      {filter === 'all' && !cat && !q && tts.length > 0 && (
        <section className="stack10">
          <div className="row between"><h2 className="h2">Saved from TikTok & Instagram</h2><button className="see" onClick={() => setFilter('tiktok')}>See all {tts.length}</button></div>
          <div className="tt-row">
            {tts.map((t) => (
              <div className="tt" key={t.id} onClick={() => push({ type: 'recipe', id: t.id })}>
                <div className="tt-thumb"><span className="tt-badge">{t.platform || 'TikTok'}</span><Food icon={iconOf(t)} size={78} /><span className="tt-play"><I.Play /></span></div>
                <b>{t.name}</b>
                <span className="sm muted">{cravingOf(t)?.label || 'Tap to pick a food'}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="stack10">
        <div className="row between"><h2 className="h2">{cat ? CRAVINGS.find((c) => c.id === cat).label : 'All recipes'}</h2><span className="muted sm">{list.length} recipe{list.length === 1 ? '' : 's'}</span></div>
        {list.length === 0 && <p className="empty">Nothing here yet. Tap + to add your own recipe.</p>}
        {list.map((r) => (
          <div className="swap" key={r.id} onClick={() => push({ type: 'recipe', id: r.id })}>
            <span className="thumb">{lastPhoto(state.log, r.id) ? <img className="thumb-img" src={lastPhoto(state.log, r.id)} alt="" /> : <Food icon={iconOf(r)} size={40} />}</span>
            <span className="grow">
              <span className="row gap6">{r.tiktok && <span className="tag dark">{r.platform || 'TikTok'}</span>}{r.mine && <span className="tag">Mine</span>}{r.edited && <span className="tag">Edited</span>}</span>
              <b className="name">{r.name}</b>
              <span className="meta">{avgStars(state.log, r.id) ? <StarsRow n={avgStars(state.log, r.id)} /> : null}{cravingOf(r)?.label || 'No food picked'}{r.time ? ` · ${r.time} min` : ''}{state.cooked[r.id] ? ` · Cooked ${state.cooked[r.id]}×` : ''}</span>
              <GoalTags r={r} />
            </span>
            <button className="icon-btn" onClick={(e) => { e.stopPropagation(); toggleSave(r.id); }}><I.Bookmark filled={state.saved.includes(r.id)} size={20} /></button>
          </div>
        ))}
      </section>
    </div>
  );
}

/* ---------------- Add / edit a recipe ---------------- */
function Editor({ state, update, pop, push, say, id, tiktok }) {
  const existing = id ? getRecipe(state, id) : null;
  const [name, setName] = useState(existing && !/^(TikTok|Instagram) recipe$/.test(existing.name) ? existing.name : '');
  const [craving, setCraving] = useState(existing?.craving || '');
  const [level, setLevel] = useState(existing?.level || 2);
  const [time, setTime] = useState(existing?.time || '');
  const [servings, setServings] = useState(existing?.servings || 2);
  const [ings, setIngs] = useState(existing ? existing.ingredients.map((i) => ({ ...i })) : []);
  const [amt, setAmt] = useState('');
  const [item, setItem] = useState('');
  const [steps, setSteps] = useState(existing ? existing.steps.join('\n') : '');
  const [source, setSource] = useState(existing?.source || '');
  const [shots, setShots] = useState([]);
  const [pasted, setPasted] = useState('');
  const [reading, setReading] = useState(false);
  const shotRef = useRef();
  const addShots = async (e) => { const fs = [...e.target.files].slice(0, 4); e.target.value = ''; const out = []; for (const f of fs) out.push(await shrink(f, 1100, 0.75)); setShots((xs) => [...xs, ...out].slice(0, 4)); };
  const fillFrom = (r) => {
    if (r.name && !name.trim()) setName(r.name);
    if (r.craving && CRAVINGS.some((c) => c.id === r.craving) && !craving) setCraving(r.craving);
    if (r.time) setTime(r.time);
    if (r.servings) setServings(r.servings);
    if (r.ingredients?.length) setIngs(r.ingredients.filter((i) => i.item).map((i) => ({ amount: i.amount || '', item: i.item, aisle: i.aisle || guessAisle(i.item) })));
    if (r.steps?.length) setSteps(r.steps.join('\n'));
  };
  const readRecipe = async () => {
    if (!shots.length && !pasted.trim()) return say('Add a screenshot or paste the caption first');
    setReading(true);
    let why = '';
    try {
      const res = await fetch('/api/extract', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(45000), body: JSON.stringify({ images: shots.map((x) => x.split(',')[1]), text: pasted, url: source }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.recipe) throw new Error(data.error || 'error ' + res.status);
      fillFrom(data.recipe);
      setShots([]); setPasted('');
      say('Recipe filled in! Check it over, then Save');
      setReading(false);
      return;
    } catch (e) { why = String(e.message || e).slice(0, 100); console.warn('AI read failed:', why); }
    // Backup: read the pasted caption without AI.
    const local = pasted.trim() ? parseCaption(pasted) : null;
    if (local && (local.ingredients.length || local.steps.length)) {
      fillFrom(local);
      setPasted('');
      say(`AI didn’t answer (${why}), so I filled in what I could from the caption. Check it over, then Save`);
    } else {
      say(shots.length && !pasted.trim() ? `Couldn’t read the screenshots (${why}). Try pasting the caption text too.` : `Couldn’t find a recipe in that text (${why}).`);
    }
    setReading(false);
  };
  const addIng = (it, am = '') => { if (!it.trim() || ings.some((i) => sameFood(i.item, it))) return; setIngs((xs) => [...xs, { amount: am.trim(), item: it.trim(), aisle: guessAisle(it) }]); };
  const save = () => {
    if (!name.trim()) return say('Give your recipe a name');
    if (!craving) return say('Pick which food it goes under');
    const patch = { name: name.trim(), craving, level: +level, time: +time || 0, servings: +servings || 1, ingredients: ings, steps: steps.split('\n').map((x) => x.trim()).filter(Boolean), source: source.trim() };
    if (existing) update((s) => patchRecipe(s, existing.id, patch));
    else { const nid = 'u-' + uid(); update((s) => ({ custom: [...(s.custom || []), { id: nid, ...patch }], saved: [...s.saved, nid] })); }
    say(existing ? 'Recipe saved' : `Added to ${CRAVINGS.find((c) => c.id === craving).label}`);
    pop();
  };
  const inKitchen = state.kitchen.filter((k) => !ings.some((i) => sameFood(i.item, k.name)));
  return (
    <div className="scroll pad stack16">
      <div className="row between"><button className="circle" onClick={pop}><I.Back /></button><button className="btn dark tiny" onClick={save}>Save</button></div>
      <h1 className="h1">{tiktok ? `Save your ${existing?.platform || 'TikTok'} recipe` : existing ? 'Edit recipe' : 'New recipe'}</h1>
      {tiktok && <p className="muted sm">{existing?.ingredients.length ? 'We pulled the recipe from the video. Pick which food it goes under so it shows up on Cravings.' : 'Pick which food it goes under so it shows up on Cravings. Add the ingredients and steps whenever you like.'}</p>}
      <section className="ai-fill stack8">
        <b>Fill it in with AI</b>
        <span className="sm muted">Screenshot the video's caption, the recipe on screen or a comment with the recipe. Or copy the caption text and paste it below.</span>
        {shots.length > 0 && <div className="shots">{shots.map((x, i) => <span key={i} className="shot"><img src={x} alt="" /><button aria-label="Remove" onClick={() => setShots((xs) => xs.filter((_, j) => j !== i))}><I.X size={12} /></button></span>)}</div>}
        <div className="row gap8">
          <button className="btn ghost sm-btn2" onClick={() => shotRef.current.click()}><I.Camera size={16} /> {shots.length ? 'Add more' : 'Add screenshots'}</button>
        </div>
        <input ref={shotRef} type="file" accept="image/*" multiple hidden onChange={addShots} />
        <textarea className="steps-in" rows="2" value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder="Or paste the caption / recipe text here" />
        <button className="btn dark" disabled={reading || (!shots.length && !pasted.trim())} onClick={readRecipe}>{reading ? 'Reading the recipe…' : 'Read recipe'}</button>
      </section>
      <label className="field"><span>Name</span><input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Grandma's turkey chili" /></label>
      <section className="stack8">
        <span className="field-l">Which food is it?</span>
        <div className="cat-grid">
          {CRAVINGS.map((c) => (
            <button key={c.id} className={'cat' + (craving === c.id ? ' on' : '')} onClick={() => setCraving(c.id)}><span className="cat-ic"><Food icon={c.icon} size={28} /></span><span>{c.label}</span></button>
          ))}
        </div>
      </section>
      <section className="stack8">
        <span className="field-l">How healthy?</span>
        <div className="seg">{[1, 2, 3].map((l) => <button key={l} className={+level === l ? 'on' : ''} onClick={() => setLevel(l)}>{levelName(state, l)}</button>)}</div>
      </section>
      <div className="row gap8">
        <label className="field grow"><span>Minutes</span><input inputMode="numeric" value={time} onChange={(e) => setTime(e.target.value.replace(/\D/g, ''))} placeholder="25" /></label>
        <label className="field grow"><span>Serves</span><input inputMode="numeric" value={servings} onChange={(e) => setServings(e.target.value.replace(/\D/g, ''))} placeholder="2" /></label>
      </div>
      <section className="stack8">
        <span className="field-l">Ingredients</span>
        {ings.length > 0 && (
          <div className="card list">
            {ings.map((i, idx) => (
              <div className="li" key={idx}>
                <span className="grow"><b>{cap(i.item)}</b>{i.amount && <span className="sm muted">{i.amount}</span>}</span>
                <button className="del" aria-label="Remove" onClick={() => setIngs((xs) => xs.filter((_, j) => j !== idx))}><I.X size={14} /></button>
              </div>
            ))}
          </div>
        )}
        <form className="row gap6" onSubmit={(e) => { e.preventDefault(); addIng(item, amt); setItem(''); setAmt(''); }}>
          <input className="own amt-in" value={amt} onChange={(e) => setAmt(e.target.value)} placeholder="1 cup" />
          <input className="own" value={item} onChange={(e) => setItem(e.target.value)} placeholder="Ingredient" />
          <button className="mini-add">Add</button>
        </form>
        {inKitchen.length > 0 && (
          <>
            <span className="sm muted">Tap to add from My kitchen</span>
            <div className="kitchen">{inKitchen.map((k) => <button key={k.id} className="sub-chip" onClick={() => addIng(k.name)}>+ {k.name}</button>)}</div>
          </>
        )}
      </section>
      <label className="field"><span>Steps (one per line)</span><textarea className="steps-in" rows="6" value={steps} onChange={(e) => setSteps(e.target.value)} placeholder={'Heat the oven to 400°F.\nSeason the chicken…'} /></label>
      <label className="field"><span>Video or website link (optional)</span><input value={source} onChange={(e) => setSource(e.target.value)} placeholder="TikTok, Instagram or website link" /></label>
      <button className="btn dark" onClick={save}>Save recipe</button>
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
      const data = await coupleApi({ action, deviceId: state.deviceId, name: name.trim(), code: code.toUpperCase().replace(/[^A-Z0-9]/g, '') });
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
        {mode === 'join' && <p className="hint"><b>Were you connected before?</b> Type the same name you used last time and you'll get your spot and your posts back.</p>}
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
      <MissingCooks {...{ state, update, say, couple }} />
      <ConnectionCard {...{ state, update, say, couple, invite }} />
    </div>
  );
}

// Cooks saved on this phone that never made it to the shared feed (for example, saved while logged out).
function MissingCooks({ state, update, say, couple }) {
  const [busy, setBusy] = useState(false);
  if (!couple.feed) return null;
  const mine = couple.feed.posts.filter((p) => p.author === state.deviceId && p.type === 'cooked');
  const missing = (state.log || []).filter((l) => l.share !== 'no' && l.share !== 'pending' && !mine.some((p) => p.recipeName === l.name && Math.abs(p.date - l.date) < 15 * 60000)).slice(0, 10);
  if (!missing.length) return null;
  const send = async () => {
    setBusy(true);
    const done = [];
    for (const l of missing.slice().reverse()) {
      try { await couple.call('post', { post: { type: 'cooked', recipeId: l.recipeId, recipeName: l.name, icon: l.icon, photo: l.photo, stars: l.stars, again: l.again, notes: l.notes } }); done.push(l.id); } catch (e) { say(e.message); break; }
    }
    update((s) => ({ log: (s.log || []).map((l) => (done.includes(l.id) ? { ...l, share: 'sent' } : l)) }));
    if (done.length) say(`Shared ${done.length} meal${done.length === 1 ? '' : 's'} 💕`);
    setBusy(false);
  };
  const skip = () => update((s) => ({ log: (s.log || []).map((l) => (missing.some((m) => m.id === l.id) ? { ...l, share: 'no' } : l)) }));
  return (
    <section className="conn-card stack10">
      <b>{missing.length} meal{missing.length === 1 ? '' : 's'} you cooked aren’t in your shared feed</b>
      <p className="sm muted">{missing.map((l) => l.name).join(', ')}</p>
      <button className="btn dark" disabled={busy} onClick={send}>{busy ? 'Sharing…' : `Share ${missing.length === 1 ? 'it' : 'them'} now`}</button>
      <button className="link-btn" onClick={skip}>Keep them private</button>
    </section>
  );
}

function ConnectionCard({ state, update, say, couple, invite }) {
  const { partner } = couple;
  const [sure, setSure] = useState('');
  const act = async (what) => {
    if (sure !== what) { setSure(what); setTimeout(() => setSure(''), 4000); return; }
    try {
      if (what === 'remove') { await couple.call('remove'); say(`Disconnected ${partner.name}. Send your code to connect again.`); couple.refresh(); }
      else { await couple.call('leave').catch(() => {}); update(() => ({ couple: null })); say('You left the space'); }
    } catch (e) { say(e.message); }
    setSure('');
  };
  return (
    <section className="conn-card stack10">
      <b>Connection</b>
      <div className="row between"><span className="sm">Space code</span><span className="code sm-code">{couple.code}</span></div>
      {partner && <button className="btn ghost" onClick={invite}>Send invite link</button>}
      {partner && <button className="btn ghost" onClick={() => act('remove')}>{sure === 'remove' ? `Tap again to disconnect ${partner.name}` : `Disconnect ${partner.name}`}</button>}
      <button className="link-btn" onClick={() => act('leave')}>{sure === 'leave' ? 'Tap again to leave' : 'Leave this space'}</button>
      <p className="hint">If someone gets logged out, they can open Us, tap "I have a code" and use the same name as before to get back in.</p>
    </section>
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
