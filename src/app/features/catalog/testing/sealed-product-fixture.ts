import { SealedProduct } from '../models/sealed-product';

export const SEALED_PRODUCT: SealedProduct = {
  id: 565606,
  name: 'Surging Sparks Booster Box',
  image: 'https://cdn.tcgtracking.com/product/565606_200w.jpg',
  url: 'https://www.tcgplayer.com/product/565606',
  category: 'Pokemon TCG',
  setName: 'SV08: Surging Sparks',
};

export const SEALED_RESPONSE = {
  product_type: 'sealed',
  set_name: SEALED_PRODUCT.setName,
  products: [
    {
      id: SEALED_PRODUCT.id,
      name: SEALED_PRODUCT.name,
      image_url: SEALED_PRODUCT.image,
      rarity: null,
      number: null,
    },
  ],
};
