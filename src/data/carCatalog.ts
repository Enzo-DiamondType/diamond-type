export type CarInfo = {
  name: string
  rarity: string
  pack: string
  image?: string
}

export const RARITY_ORDER = [
  'Common',
  'Uncommon',
  'Rare',
  'Epic',
  'Legendary',
  'Diamond',
  'Admin',
  'Event-win-only',
]

export const CAR_CATALOG: Record<string, CarInfo> = {
  starter: {
    name: 'Starter',
    rarity: 'Common',
    pack: 'Miscellaneous',
    image: '/cars/starter.png',
  },
  test_reverse_runner: {
    name: 'Rightlane',
    rarity: 'Common',
    pack: 'Test Pack',
    image: 'https://media.base44.com/images/public/6987bf37a24a978f52d7be71/e7c548d59_Firefly_Gemini_Flash_flip_the_car_to_be_facing_right_670353-removebg-preview.png',
  },
  test_red_enzo: {
    name: 'Red Enzo',
    rarity: 'Uncommon',
    pack: 'Test Pack',
    image: 'https://media.base44.com/images/public/6987bf37a24a978f52d7be71/dfe4ea3f5_Firefly_Gemini_Flash_make_another_pixel_vehicle_that_looks_like_this_but_make_it_a_red_ferrari_enzo_405976-removebg-preview.png',
  },
  test_yellow_w1: {
    name: 'Solar W1',
    rarity: 'Rare',
    pack: 'Test Pack',
    image: 'https://media.base44.com/images/public/6987bf37a24a978f52d7be71/05e2c8ef2_Firefly_Gemini_Flash_make_this_car_yellow_instead_and_make_it_a_mclaren_w1_instead_of_a_p1__405976-removebg-preview.png',
  },
  test_aqua_gt: {
    name: 'Aurora GT',
    rarity: 'Epic',
    pack: 'Test Pack',
    image: 'https://media.base44.com/images/public/6987bf37a24a978f52d7be71/1ecf988e6_Firefly_Gemini_Flash_instead_of_a_pixelated_ferrari_enzo_make_it_a_pixilated_dark_blue_to_green_gradient_f_405976__1_-removebg-preview.png',
  },
  test_bugatti_chiron: {
    name: 'Bugatti Chiron',
    rarity: 'Legendary',
    pack: 'Test Pack',
    image: 'https://media.base44.com/images/public/6987bf37a24a978f52d7be71/f5c978955_Firefly_Gemini_Flash_instead_of_a_ferrari_make_it_a_pixlated_bugatti_chiron_149745-removebg-preview.png',
  },
  test_golden_laferrari: {
    name: 'Golden LaFerrari',
    rarity: 'Diamond',
    pack: 'Test Pack',
    image: 'https://media.base44.com/images/public/6987bf37a24a978f52d7be71/0128668ab_Firefly_Gemini_Flash_instead_of_a_ferrari_make_it_a_pixlated_glowing_Golden_ferrari_laferrari_that_is_shin_149745-removebg-preview.png',
  },
}
