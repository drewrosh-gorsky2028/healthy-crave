// Ingredient format: "amount|name|aisle". Aisle: P produce, D dairy and eggs, M meat and fish, A pantry.
// Fridge items are P, D and M. Pantry items are A.

export const LEVELS = { 1: 'Lighter', 2: 'Balanced', 3: 'Super healthy' };

export const CRAVINGS = [
  { id: 'pizza', label: 'Pizza', icon: 'pizza' },
  { id: 'burgers', label: 'Burgers', icon: 'burgers' },
  { id: 'chinese', label: 'Chinese', icon: 'chinese' },
  { id: 'american', label: 'American', icon: 'american' },
  { id: 'mexican', label: 'Mexican', icon: 'mexican' },
  { id: 'italian', label: 'Italian', icon: 'italian' },
  { id: 'sushi', label: 'Sushi', icon: 'sushi' },
  { id: 'indian', label: 'Indian', icon: 'indian' },
  { id: 'thai', label: 'Thai', icon: 'thai' },
  { id: 'chicken', label: 'Chicken', icon: 'chicken' },
  { id: 'fries', label: 'Fries', icon: 'fries' },
  { id: 'mac', label: 'Mac & cheese', icon: 'mac' },
  { id: 'icecream', label: 'Ice cream', icon: 'icecream' },
  { id: 'donuts', label: 'Donuts', icon: 'donuts' },
  { id: 'chips', label: 'Chips', icon: 'chips' },
  { id: 'soda', label: 'Soda', icon: 'soda' },
];

const R = (craving, level, name, time, servings, ing, steps) => ({
  id: `${craving}-${level}`, craving, level, name, time, servings,
  ingredients: ing.map((s) => { const [amount, item, aisle] = s.split('|'); return { amount, item, aisle }; }),
  steps,
});

export const RECIPES = [
  R('pizza', 1, 'Greek yogurt-dough flatbread pizza', 20, 2,
    ['1 cup|Greek yogurt|D', '1 cup|self-rising flour|A', '½ cup|marinara sauce|A', '1 cup|mozzarella|D', '1 cup|spinach|P', '1|bell pepper|P'],
    ['Heat the oven to 450°F.', 'Mix yogurt and flour into a soft dough, then press it thin on a lined tray.', 'Bake the crust 8 minutes.', 'Add sauce, cheese and veggies, then bake 8 more minutes.']),
  R('pizza', 2, 'Cauliflower-crust margherita', 25, 2,
    ['1 head|cauliflower|P', '1|eggs|D', '½ cup|parmesan|D', '½ cup|marinara sauce|A', '4 oz|fresh mozzarella|D', '1 handful|basil|P'],
    ['Heat the oven to 425°F. Rice the cauliflower and microwave it 5 minutes.', 'Squeeze out the water in a towel, then mix with egg and parmesan.', 'Press into a round and bake 15 minutes.', 'Top with sauce and mozzarella, bake 8 minutes, then add basil.']),
  R('pizza', 3, 'Portobello pizza caps', 15, 2,
    ['4|portobello mushrooms|P', '½ cup|marinara sauce|A', '½ cup|mozzarella|D', '1 cup|cherry tomatoes|P', '1 handful|basil|P', '1 tbsp|olive oil|A'],
    ['Heat the oven to 400°F. Scrape out the mushroom gills.', 'Brush with olive oil and bake 5 minutes.', 'Fill with sauce, cheese and tomatoes.', 'Bake 8 minutes and top with basil.']),

  R('burgers', 1, 'Salmon burger on a whole-wheat bun', 25, 4,
    ['1 lb|salmon|M', '1|eggs|D', '½ cup|breadcrumbs|A', '4|whole-wheat buns|A', '1|lemon|P', '1 head|lettuce|P'],
    ['Finely chop the salmon.', 'Mix with egg, breadcrumbs and lemon zest, then shape 4 patties.', 'Cook 4 minutes per side in a hot pan.', 'Serve on buns with lettuce.']),
  R('burgers', 2, 'Black bean and quinoa burger', 30, 4,
    ['1 can|black beans|A', '½ cup|quinoa|A', '1|eggs|D', '½|onion|P', '1 tsp|cumin|A', '4|whole-wheat buns|A', '1|avocado|P'],
    ['Cook the quinoa.', 'Mash the beans, then mix in quinoa, egg, onion and cumin.', 'Shape 4 patties and chill 10 minutes.', 'Cook 5 minutes per side and serve with avocado.']),
  R('burgers', 3, 'Turkey smash burger lettuce wraps', 20, 4,
    ['1 lb|ground turkey|M', '1 head|lettuce|P', '1|tomato|P', '½|onion|P', '4 slices|cheddar|D', '2 tbsp|mustard|A'],
    ['Roll the turkey into 8 balls.', 'Smash them flat in a very hot pan and cook 2 minutes per side.', 'Add cheese for the last minute.', 'Wrap in lettuce with tomato, onion and mustard.']),

  R('chinese', 1, 'Baked orange chicken', 30, 4,
    ['1.5 lb|chicken breast|M', '2|eggs|D', '½ cup|cornstarch|A', '2|oranges|P', '3 tbsp|soy sauce|A', '2 tbsp|honey|A', '2 cups|brown rice|A'],
    ['Heat the oven to 425°F. Cut the chicken into bites.', 'Dip in egg, then cornstarch, and bake 20 minutes.', 'Simmer orange juice, zest, soy sauce and honey until thick.', 'Toss the chicken in the sauce and serve with rice.']),
  R('chinese', 2, 'Veggie-loaded chicken stir-fry with brown rice', 25, 4,
    ['1 lb|chicken thighs|M', '2 cups|broccoli|P', '1|bell pepper|P', '2|carrots|P', '3 cloves|garlic|A', '3 tbsp|soy sauce|A', '2 cups|brown rice|A'],
    ['Cook the rice.', 'Slice the chicken and sear it in a hot pan.', 'Add the veggies and garlic and stir-fry 5 minutes.', 'Add soy sauce, toss, and serve over rice.']),
  R('chinese', 3, 'Cauliflower fried rice with shrimp', 20, 3,
    ['1 head|cauliflower|P', '12 oz|shrimp|M', '2|eggs|D', '1 cup|peas|P', '2|carrots|P', '3 tbsp|soy sauce|A', '2|green onions|P'],
    ['Rice the cauliflower.', 'Cook the shrimp, then set aside.', 'Scramble the eggs, add cauliflower, peas and carrots, and cook 5 minutes.', 'Add shrimp, soy sauce and green onions.']),

  R('american', 1, 'Turkey hot dogs on whole-wheat buns with slaw', 15, 4,
    ['4|turkey hot dogs|M', '4|whole-wheat buns|A', '2 cups|cabbage|P', '1|carrots|P', '¼ cup|Greek yogurt|D', '1 tbsp|apple cider vinegar|A'],
    ['Grill or pan-cook the hot dogs.', 'Shred the cabbage and carrot.', 'Mix with yogurt and vinegar for the slaw.', 'Serve the hot dogs in buns topped with slaw.']),
  R('american', 2, 'BBQ chicken and sweet potato bowl', 35, 4,
    ['1 lb|chicken breast|M', '2|sweet potatoes|P', '¼ cup|BBQ sauce|A', '1 can|black beans|A', '1 cup|corn|P', '1|avocado|P'],
    ['Heat the oven to 425°F. Cube and roast the sweet potatoes 25 minutes.', 'Cook the chicken, then brush with BBQ sauce.', 'Warm the beans and corn.', 'Build bowls and top with avocado.']),
  R('american', 3, 'Grilled chicken Cobb salad', 20, 2,
    ['2|chicken breast|M', '1 head|lettuce|P', '2|eggs|D', '1|avocado|P', '1 cup|cherry tomatoes|P', '2 tbsp|olive oil|A'],
    ['Grill the chicken and slice it.', 'Hard-boil the eggs for 10 minutes.', 'Chop the lettuce, tomatoes and avocado.', 'Arrange in rows and dress with olive oil.']),

  R('mexican', 1, 'Fish tacos with cabbage slaw', 20, 4,
    ['1 lb|white fish|M', '8|corn tortillas|A', '2 cups|cabbage|P', '2|limes|P', '¼ cup|Greek yogurt|D', '1 tsp|chili powder|A'],
    ['Season the fish with chili powder and cook 3 minutes per side.', 'Toss the cabbage with lime juice.', 'Mix yogurt with lime for a quick crema.', 'Fill warm tortillas with fish, slaw and crema.']),
  R('mexican', 2, 'Sweet potato and black bean tacos', 25, 4,
    ['2|sweet potatoes|P', '1 can|black beans|A', '8|corn tortillas|A', '1|avocado|P', '1|limes|P', '1 tsp|cumin|A'],
    ['Heat the oven to 425°F. Cube and roast the sweet potatoes with cumin 20 minutes.', 'Warm the beans.', 'Mash the avocado with lime.', 'Fill tortillas and top with avocado.']),
  R('mexican', 3, 'Ground turkey lettuce-wrap tacos', 20, 4,
    ['1 lb|ground turkey|M', '1 head|lettuce|P', '1|tomato|P', '½|onion|P', '1 tbsp|taco seasoning|A', '½ cup|salsa|A'],
    ['Brown the turkey with the onion.', 'Add taco seasoning and a splash of water.', 'Chop the tomato.', 'Spoon into lettuce cups and top with salsa.']),

  R('italian', 1, 'Whole-wheat spaghetti and turkey meatballs', 35, 4,
    ['1 lb|ground turkey|M', '1|eggs|D', '½ cup|breadcrumbs|A', '8 oz|whole-wheat spaghetti|A', '1 jar|marinara sauce|A', '¼ cup|parmesan|D'],
    ['Heat the oven to 400°F.', 'Mix turkey, egg, breadcrumbs and half the parmesan, then roll into balls.', 'Bake 18 minutes, then simmer in the sauce.', 'Serve over the spaghetti with more parmesan.']),
  R('italian', 2, 'Chickpea pasta with roasted veggies', 25, 4,
    ['8 oz|chickpea pasta|A', '1|zucchini|P', '1|bell pepper|P', '1 cup|cherry tomatoes|P', '3 cloves|garlic|A', '2 tbsp|olive oil|A', '¼ cup|parmesan|D'],
    ['Heat the oven to 425°F. Roast the veggies with oil and garlic 20 minutes.', 'Boil the pasta.', 'Toss together with a splash of pasta water.', 'Top with parmesan.']),
  R('italian', 3, 'Zucchini noodle primavera', 20, 2,
    ['3|zucchini|P', '1 cup|cherry tomatoes|P', '1 cup|spinach|P', '3 cloves|garlic|A', '2 tbsp|olive oil|A', '1 handful|basil|P'],
    ['Spiralize the zucchini.', 'Cook the garlic and tomatoes in oil until they burst.', 'Add the spinach and zucchini noodles for 2 minutes.', 'Finish with basil.']),

  R('sushi', 1, 'California roll with brown rice', 30, 2,
    ['1 cup|brown rice|A', '4 sheets|nori|A', '4 oz|imitation crab|M', '1|avocado|P', '1|cucumber|P', '1 tbsp|rice vinegar|A'],
    ['Cook the rice and stir in the vinegar.', 'Spread rice on the nori.', 'Line up crab, avocado and cucumber, then roll tight.', 'Slice with a wet knife.']),
  R('sushi', 2, 'Salmon poke bowl', 20, 2,
    ['8 oz|salmon|M', '1 cup|brown rice|A', '1|cucumber|P', '1|avocado|P', '1|carrots|P', '2 tbsp|soy sauce|A', '1 tsp|sesame seeds|A'],
    ['Cook the rice.', 'Cube the salmon and toss with soy sauce.', 'Slice the cucumber, avocado and carrot.', 'Build bowls and top with sesame seeds.']),
  R('sushi', 3, 'Rice-free cucumber sushi rolls', 20, 2,
    ['2|cucumber|P', '6 oz|salmon|M', '1|avocado|P', '2 oz|cream cheese|D', '1 tsp|sesame seeds|A'],
    ['Slice the cucumbers into long thin ribbons.', 'Lay out the ribbons and spread with a little cream cheese.', 'Add salmon and avocado and roll up.', 'Sprinkle with sesame seeds.']),

  R('indian', 1, 'Lighter chicken tikka masala with yogurt sauce', 40, 4,
    ['1.5 lb|chicken thighs|M', '1 cup|Greek yogurt|D', '1 can|crushed tomatoes|A', '1|onion|P', '3 cloves|garlic|A', '2 tbsp|garam masala|A', '2 cups|brown rice|A'],
    ['Marinate the chicken in half the yogurt and spices.', 'Sear the chicken, then set aside.', 'Cook onion and garlic, add tomatoes and simmer 10 minutes.', 'Stir in the rest of the yogurt and the chicken, and serve with rice.']),
  R('indian', 2, 'Chana masala with brown rice', 30, 4,
    ['2 cans|chickpeas|A', '1 can|crushed tomatoes|A', '1|onion|P', '3 cloves|garlic|A', '1 tbsp|ginger|P', '2 tbsp|garam masala|A', '2 cups|brown rice|A'],
    ['Cook the rice.', 'Cook the onion, garlic and ginger until soft.', 'Add spices, tomatoes and chickpeas and simmer 15 minutes.', 'Serve over the rice.']),
  R('indian', 3, 'Tandoori chicken with cucumber raita salad', 30, 4,
    ['1.5 lb|chicken thighs|M', '1 cup|Greek yogurt|D', '2 tbsp|tandoori spice|A', '1|cucumber|P', '1|lemon|P', '2 cups|spinach|P'],
    ['Coat the chicken in half the yogurt and the spice.', 'Bake at 450°F for 22 minutes.', 'Grate the cucumber into the rest of the yogurt with lemon.', 'Serve over spinach with the raita.']),

  R('thai', 1, 'Lighter pad thai with half zucchini noodles', 25, 3,
    ['4 oz|rice noodles|A', '2|zucchini|P', '8 oz|shrimp|M', '2|eggs|D', '2 tbsp|peanut butter|A', '2 tbsp|soy sauce|A', '1|limes|P'],
    ['Soak the noodles and spiralize the zucchini.', 'Cook the shrimp and scramble the eggs.', 'Whisk peanut butter, soy sauce and lime.', 'Toss everything together for 2 minutes.']),
  R('thai', 2, 'Thai green curry with chicken and veggies', 30, 4,
    ['1 lb|chicken thighs|M', '1 can|light coconut milk|A', '2 tbsp|green curry paste|A', '1|bell pepper|P', '2 cups|broccoli|P', '2 cups|brown rice|A'],
    ['Cook the rice.', 'Fry the curry paste 1 minute, then add coconut milk.', 'Add chicken and veggies and simmer 15 minutes.', 'Serve over the rice.']),
  R('thai', 3, 'Thai peanut chicken lettuce wraps', 20, 4,
    ['1 lb|ground chicken|M', '1 head|lettuce|P', '2|carrots|P', '1|cucumber|P', '2 tbsp|peanut butter|A', '2 tbsp|soy sauce|A', '1|limes|P'],
    ['Brown the chicken.', 'Whisk peanut butter, soy sauce and lime, then toss with the chicken.', 'Shred the carrot and cucumber.', 'Spoon into lettuce cups.']),

  R('chicken', 1, 'Air-fryer buttermilk drumsticks', 30, 4,
    ['8|chicken drumsticks|M', '1 cup|buttermilk|D', '½ cup|flour|A', '1 tsp|paprika|A', '1 tsp|garlic powder|A'],
    ['Soak the drumsticks in buttermilk for at least 15 minutes.', 'Coat in flour mixed with the spices.', 'Spray with oil.', 'Air-fry at 380°F for 25 minutes, turning once.']),
  R('chicken', 2, 'Cornflake-crusted baked tenders', 35, 4,
    ['1.5 lb|chicken tenders|M', '2|eggs|D', '3 cups|cornflakes|A', '1 tsp|paprika|A', '¼ cup|honey mustard|A'],
    ['Heat the oven to 425°F.', 'Crush the cornflakes with paprika.', 'Dip the chicken in egg, then the crumbs.', 'Bake 20 minutes and serve with honey mustard.']),
  R('chicken', 3, 'Almond-crusted chicken bites', 25, 4,
    ['1.5 lb|chicken breast|M', '2|eggs|D', '1 cup|almond flour|A', '¼ cup|parmesan|D', '1 tsp|garlic powder|A'],
    ['Heat the oven to 425°F. Cut the chicken into bites.', 'Mix almond flour, parmesan and garlic powder.', 'Dip in egg, then the almond mix.', 'Bake 15 minutes until golden.']),

  R('fries', 1, 'Air-fryer sweet potato wedges', 30, 2,
    ['2|sweet potatoes|P', '1 tbsp|olive oil|A', '1 tsp|smoked paprika|A', '¼ cup|Greek yogurt|D'],
    ['Cut the sweet potatoes into wedges.', 'Toss with oil and paprika.', 'Air-fry at 400°F for 18 minutes, shaking halfway.', 'Dip in yogurt.']),
  R('fries', 2, 'Crispy baked zucchini fries', 25, 2,
    ['2|zucchini|P', '1|eggs|D', '½ cup|panko|A', '¼ cup|parmesan|D', '½ cup|marinara sauce|A'],
    ['Heat the oven to 425°F. Cut the zucchini into sticks.', 'Dip in egg, then panko mixed with parmesan.', 'Bake 20 minutes.', 'Serve with warm marinara.']),
  R('fries', 3, 'Parmesan roasted carrot fries', 30, 2,
    ['1 lb|carrots|P', '1 tbsp|olive oil|A', '¼ cup|parmesan|D', '1 tsp|garlic powder|A'],
    ['Heat the oven to 425°F. Cut the carrots into sticks.', 'Toss with oil and garlic powder.', 'Roast 22 minutes.', 'Sprinkle with parmesan and roast 3 more minutes.']),

  R('mac', 1, 'Cottage cheese protein mac', 20, 4,
    ['8 oz|whole-wheat macaroni|A', '1 cup|cottage cheese|D', '1 cup|cheddar|D', '½ cup|milk|D', '1 cup|broccoli|P'],
    ['Boil the pasta, adding broccoli for the last 3 minutes.', 'Blend the cottage cheese and milk until smooth.', 'Warm the sauce with cheddar until melted.', 'Stir in the pasta and broccoli.']),
  R('mac', 2, 'Butternut squash mac', 25, 4,
    ['8 oz|whole-wheat macaroni|A', '2 cups|butternut squash|P', '1 cup|cheddar|D', '½ cup|milk|D', '3 cloves|garlic|A'],
    ['Steam the squash until soft.', 'Blend with milk and garlic.', 'Warm the sauce with cheddar.', 'Stir in the cooked pasta.']),
  R('mac', 3, 'Cauliflower mac and cheese', 30, 4,
    ['1 head|cauliflower|P', '1 cup|cheddar|D', '½ cup|milk|D', '2 oz|cream cheese|D', '¼ cup|panko|A'],
    ['Heat the oven to 375°F. Steam the cauliflower florets 6 minutes.', 'Melt cheddar, milk and cream cheese into a sauce.', 'Fold in the cauliflower and top with panko.', 'Bake 15 minutes.']),

  R('icecream', 1, 'Cottage cheese protein ice cream', 10, 2,
    ['2 cups|cottage cheese|D', '3 tbsp|maple syrup|A', '1 tsp|vanilla|A', '½ cup|strawberries|P'],
    ['Blend the cottage cheese, maple and vanilla until smooth.', 'Fold in chopped strawberries.', 'Freeze 2 hours, stirring once.', 'Let it soften 5 minutes before scooping.']),
  R('icecream', 2, 'Greek yogurt frozen berry bark', 10, 4,
    ['2 cups|Greek yogurt|D', '2 tbsp|honey|A', '1 cup|blueberries|P', '½ cup|strawberries|P', '2 tbsp|dark chocolate chips|A'],
    ['Mix the yogurt and honey.', 'Spread on a lined tray.', 'Scatter the berries and chocolate on top.', 'Freeze 2 hours and break into pieces.']),
  R('icecream', 3, 'Banana "nice cream"', 5, 2,
    ['3|frozen bananas|P', '2 tbsp|milk|D', '1 tbsp|peanut butter|A', '1 tbsp|dark chocolate chips|A'],
    ['Slice and freeze the bananas ahead of time.', 'Blend with milk until creamy.', 'Swirl in the peanut butter.', 'Top with chocolate chips.']),

  R('donuts', 1, 'Greek yogurt baked donuts', 25, 6,
    ['1 cup|Greek yogurt|D', '1 cup|flour|A', '2|eggs|D', '¼ cup|maple syrup|A', '1 tsp|baking powder|A'],
    ['Heat the oven to 350°F and grease a donut pan.', 'Whisk the wet ingredients, then fold in the dry.', 'Pipe into the pan.', 'Bake 12 minutes.']),
  R('donuts', 2, 'Baked apple cinnamon donuts', 25, 6,
    ['1|apple|P', '1 cup|oat flour|A', '2|eggs|D', '¼ cup|maple syrup|A', '1 tsp|cinnamon|A', '1 tsp|baking powder|A'],
    ['Heat the oven to 350°F. Grate the apple.', 'Mix everything into a batter.', 'Spoon into a donut pan.', 'Bake 14 minutes and dust with cinnamon.']),
  R('donuts', 3, 'Banana oat donut bites', 20, 4,
    ['2|bananas|P', '1 cup|rolled oats|A', '1|eggs|D', '1 tsp|cinnamon|A'],
    ['Heat the oven to 350°F.', 'Mash the bananas and mix in oats, egg and cinnamon.', 'Spoon into a mini muffin pan.', 'Bake 15 minutes.']),

  R('chips', 1, 'Air-fryer tortilla chips with fresh salsa', 15, 4,
    ['8|corn tortillas|A', '3|tomato|P', '½|onion|P', '1|limes|P', '1 handful|cilantro|P'],
    ['Cut the tortillas into triangles and spray with oil.', 'Air-fry at 350°F for 6 minutes.', 'Dice the tomato, onion and cilantro.', 'Mix with lime and salt for the salsa.']),
  R('chips', 2, 'Crispy roasted chickpeas', 30, 4,
    ['2 cans|chickpeas|A', '1 tbsp|olive oil|A', '1 tsp|smoked paprika|A', '½ tsp|garlic powder|A'],
    ['Heat the oven to 400°F. Rinse and dry the chickpeas well.', 'Toss with oil and spices.', 'Roast 25 minutes, shaking halfway.', 'Let them cool to get crunchy.']),
  R('chips', 3, 'Baked kale chips', 20, 2,
    ['1 bunch|kale|P', '1 tbsp|olive oil|A', '2 tbsp|parmesan|D'],
    ['Heat the oven to 300°F.', 'Tear the kale and massage it with oil.', 'Spread in one layer and bake 15 minutes.', 'Sprinkle with parmesan.']),

  R('soda', 1, 'Orange-vanilla sparkling float', 5, 2,
    ['2|oranges|P', '2 cups|sparkling water|A', '½ tsp|vanilla|A', '2 scoops|vanilla Greek yogurt|D'],
    ['Juice the oranges.', 'Stir in the vanilla.', 'Top with sparkling water.', 'Float a scoop of frozen yogurt on top.']),
  R('soda', 2, 'Homemade ginger fizz', 10, 2,
    ['2 tbsp|ginger|P', '1 tbsp|honey|A', '1|limes|P', '2 cups|sparkling water|A'],
    ['Grate the ginger and steep in ¼ cup hot water with honey for 5 minutes.', 'Strain and cool.', 'Add lime juice.', 'Top with sparkling water and ice.']),
  R('soda', 3, 'Sparkling berry-mint water', 5, 2,
    ['½ cup|strawberries|P', '1 handful|mint|P', '1|limes|P', '2 cups|sparkling water|A'],
    ['Muddle the berries and mint.', 'Add lime juice.', 'Top with sparkling water.', 'Serve over ice.']),
];

// What a cooked recipe turns into in the fridge.
export const MEAL_NAMES = {
  'chicken-1': 'Buttermilk drumsticks', 'chicken-2': 'Chicken tenders', 'chicken-3': 'Almond chicken bites',
};

export const STARTER_KITCHEN = [
  { name: 'Eggs', place: 'fridge' }, { name: 'Spinach', place: 'fridge', soon: true },
  { name: 'Chicken thighs', place: 'fridge' }, { name: 'Greek yogurt', place: 'fridge' },
  { name: 'Milk', place: 'fridge' }, { name: 'Carrots', place: 'fridge' },
  { name: 'Brown rice', place: 'pantry' }, { name: 'Black beans', place: 'pantry' },
  { name: 'Olive oil', place: 'pantry' }, { name: 'Garlic', place: 'pantry' }, { name: 'Soy sauce', place: 'pantry' },
];

export const STARTER_TIKTOKS = [
  { id: 't1', url: '', title: 'Lighter baked feta pasta', icon: 'italian', level: 2 },
  { id: 't2', url: '', title: 'Crispy "fried" chicken, air-fryer', icon: 'chicken', level: 1 },
  { id: 't3', url: '', title: 'Protein cookie dough bites', icon: 'donuts', level: 2 },
];

// Demo result when the AI scan isn't connected yet.
export const DEMO_SCAN = [
  { name: 'Eggs', place: 'fridge' }, { name: 'Milk', place: 'fridge' }, { name: 'Spinach', place: 'fridge' },
  { name: 'Bell pepper', place: 'fridge' }, { name: 'Cheddar', place: 'fridge' }, { name: 'Strawberries', place: 'fridge' },
  { name: 'Hot sauce', place: 'fridge', unsure: true }, { name: 'Brown rice', place: 'pantry' },
  { name: 'Chickpeas', place: 'pantry' }, { name: 'Peanut butter', place: 'pantry' }, { name: 'Rolled oats', place: 'pantry' },
];

export const AISLES = { P: 'Produce', D: 'Dairy and eggs', M: 'Meat and fish', A: 'Pantry', O: 'Other' };
