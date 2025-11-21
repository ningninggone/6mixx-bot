import dotenv from 'dotenv';
dotenv.config();

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDatabase } from './src/database/connection.js';
import { ShopCategory } from './src/database/models/ShopCategory.js';
import { ShopSubcategory } from './src/database/models/ShopSubcategory.js';
import { ShopProduct } from './src/database/models/ShopProduct.js';
import { ShopProductVersion } from './src/database/models/ShopProductVersion.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Generate unique product code from product name
 * Code format: uppercase letters and numbers, taken from first letters of words
 */
function generateProductCode(productName, usedCodes) {
  // Clean the product name and split into words
  const cleanName = productName
    .replace(/[^\w\s]/g, '') // Remove special characters
    .replace(/\s+/g, ' ') // Normalize spaces
    .trim();

  const words = cleanName.split(' ').filter(word => word.length > 0);

  // Extract first letters from words
  let code = '';
  for (const word of words) {
    if (word.length > 0) {
      code += word.charAt(0).toUpperCase();
    }
  }

  // If code is too short or empty, add numbers
  if (code.length < 3) {
    // Add some numbers based on product name length
    const numPart = (productName.length % 100).toString().padStart(2, '0');
    code += numPart;
  }

  // Ensure uniqueness
  let finalCode = code;
  let counter = 1;

  while (usedCodes.has(finalCode)) {
    // Add number suffix if code already exists
    const baseCode = code.substring(0, Math.min(code.length, 6)); // Keep base short
    finalCode = baseCode + counter;
    counter++;
  }

  usedCodes.add(finalCode);
  return finalCode;
}

/**
 * Clear all existing shop data
 */
async function clearShopData() {
  console.log('🗑️  Clearing existing shop data...');

  try {
    // Delete in reverse order to maintain referential integrity
    await ShopProductVersion.deleteMany({});
    console.log('✅ Cleared ShopProductVersion collection');

    await ShopProduct.deleteMany({});
    console.log('✅ Cleared ShopProduct collection');

    await ShopSubcategory.deleteMany({});
    console.log('✅ Cleared ShopSubcategory collection');

    await ShopCategory.deleteMany({});
    console.log('✅ Cleared ShopCategory collection');

    console.log('🎉 All shop data cleared successfully!');
  } catch (error) {
    console.error('❌ Error clearing shop data:', error);
    throw error;
  }
}

/**
 * Read shop data from JSON file
 */
function readShopData() {
  console.log('📖 Reading shop data from JSON file...');

  try {
    const shopJsonPath = path.join(__dirname, 'src', 'commands', 'general', 'shop.json');
    const shopData = JSON.parse(fs.readFileSync(shopJsonPath, 'utf8'));

    console.log(`✅ Loaded ${shopData.length} shop entries from JSON`);
    return shopData;
  } catch (error) {
    console.error('❌ Error reading shop data:', error);
    throw error;
  }
}

/**
 * Import categories
 */
async function importCategories(shopData) {
  console.log('📝 Importing categories...');

  // Extract unique categories
  const categories = [...new Set(shopData.map(item => item.category_parent))];

  // Define category positions (Merch first, then Album, then Fanlight)
  const categoryOrder = ['Merch', 'Album', 'Fanlight'];

  const categoryDocuments = [];
  for (let i = 0; i < categories.length; i++) {
    const categoryName = categories[i];
    const position = categoryOrder.indexOf(categoryName) + 1;
    categoryDocuments.push({
      name: categoryName,
      position: position
    });
  }

  try {
    const result = await ShopCategory.insertMany(categoryDocuments);
    console.log(`✅ Imported ${result.length} categories`);

    // Create a map for easy lookup
    const categoryMap = {};
    for (const doc of result) {
      categoryMap[doc.name] = doc._id;
    }

    return categoryMap;
  } catch (error) {
    console.error('❌ Error importing categories:', error);
    throw error;
  }
}

/**
 * Import subcategories
 */
async function importSubcategories(shopData, categoryMap) {
  console.log('📝 Importing subcategories...');

  // Define subcategory orders for each category
  const merchSubcategoryOrder = [
    'Blue Valentine: inside the heart',
    'NSWER VACATION',
    'The Chronicles of NMIXX',
    'Fe3O4: FORWARD',
    'Magazie',
    'MIXXPEDIA: PICK MACAU & HONGKONG',
    'VER.1',
    'VER.2',
    "SEASON'S GREETINGS",
    'NMIXX CHANGE UP : MIXX LAB',
    'Fe3O4: STICK OUT POP-UP',
    'MIXX UNIVERSITY',
    'MIXXPEDIA: PICK PARIS',
    'MIXXPEDIA: PICK LA',
    'movvat',
    'GREEN PROJECT',
    '1st Official Merch',
    'CHEERING'
  ];

  const albumSubcategoryOrder = [
    'BLUE VALENTINE',
    'Fe3O4: FORWARD',
    'Fe3O4: STICK OUT',
    'Fe3O4: BREAK',
    'A Midsummer',
    'expérgo',
    'ENTWURF',
    'AD MARE'
  ];

  const subcategoryOrderMap = {
    'Merch': merchSubcategoryOrder,
    'Album': albumSubcategoryOrder,
    'Fanlight': ['CHEERING'] // Only one subcategory for Fanlight
  };

  // Group by category and subcategory
  const subcategoryMap = new Map();

  for (const item of shopData) {
    const categoryId = categoryMap[item.category_parent];
    const categoryName = item.category_parent;
    const subcategoryName = item.category_child;
    const key = `${categoryId}_${subcategoryName}`;

    if (!subcategoryMap.has(key)) {
      const order = subcategoryOrderMap[categoryName];
      const position = order ? order.indexOf(subcategoryName) + 1 : 1;

      subcategoryMap.set(key, {
        name: subcategoryName,
        categoryId: categoryId,
        position: position
      });
    }
  }

  try {
    const subcategoryDocuments = Array.from(subcategoryMap.values());
    const result = await ShopSubcategory.insertMany(subcategoryDocuments);
    console.log(`✅ Imported ${result.length} subcategories`);

    // Create a map for easy lookup
    const subcategoryLookupMap = {};
    for (const doc of result) {
      const key = `${doc.categoryId}_${doc.name}`;
      subcategoryLookupMap[key] = doc._id;
    }

    return subcategoryLookupMap;
  } catch (error) {
    console.error('❌ Error importing subcategories:', error);
    throw error;
  }
}

/**
 * Import products
 */
async function importProducts(shopData, categoryMap, subcategoryMap) {
  console.log('📝 Importing products...');

  const productDocuments = [];
  const productVersionMap = new Map(); // To store versions for later import
  const usedCodes = new Set(); // Track used product codes

  for (const item of shopData) {
    const categoryId = categoryMap[item.category_parent];
    const subcategoryId = subcategoryMap[`${categoryId}_${item.category_child}`];

    for (const product of item.products) {
      const productCode = generateProductCode(product.name, usedCodes);
      const hasVersions = product.versions && product.versions.length > 0;

      // Calculate price and daily income
      const basePrice = product.price;
      const actualPrice = basePrice * 20000; // Nhân với 20000
      const dailyIncome = Math.floor(actualPrice * 0.01); // 1% của price

      const productDoc = {
        name: product.name,
        code: productCode,
        subcategoryId: subcategoryId,
        price: actualPrice,
        hasVersions: hasVersions,
        dailyIncome: dailyIncome
      };

      productDocuments.push(productDoc);

      // Store versions for later processing
      if (hasVersions) {
        productVersionMap.set(productCode, product.versions);
      }
    }
  }

  try {
    const result = await ShopProduct.insertMany(productDocuments);
    console.log(`✅ Imported ${result.length} products`);

    // Create a map for easy lookup by code
    const productLookupMap = {};
    for (const doc of result) {
      productLookupMap[doc.code] = doc._id;
    }

    return { products: result, productLookupMap, productVersionMap };
  } catch (error) {
    console.error('❌ Error importing products:', error);
    throw error;
  }
}

/**
 * Import product versions
 */
async function importProductVersions(products, productLookupMap, productVersionMap) {
  console.log('📝 Importing product versions...');

  const versionDocuments = [];

  for (const product of products) {
    if (product.hasVersions) {
      const versions = productVersionMap.get(product.code);
      if (versions) {
        for (const versionName of versions) {
          versionDocuments.push({
            productId: product._id,
            versionName: versionName
          });
        }
      }
    }
  }

  try {
    if (versionDocuments.length > 0) {
      const result = await ShopProductVersion.insertMany(versionDocuments);
      console.log(`✅ Imported ${result.length} product versions`);
      return result;
    } else {
      console.log('ℹ️  No product versions to import');
      return [];
    }
  } catch (error) {
    console.error('❌ Error importing product versions:', error);
    throw error;
  }
}

/**
 * Main import function
 */
async function importShopData() {
  try {
    // Connect to database
    await connectDatabase();
    console.log('🔗 Connected to database');

    // Step 1: Clear existing data
    await clearShopData();

    // Step 2: Read shop data
    const shopData = readShopData();

    // Step 3: Import categories
    const categoryMap = await importCategories(shopData);

    // Step 4: Import subcategories
    const subcategoryMap = await importSubcategories(shopData, categoryMap);

    // Step 5: Import products
    const { products, productLookupMap, productVersionMap } = await importProducts(shopData, categoryMap, subcategoryMap);

    // Step 6: Import product versions
    await importProductVersions(products, productLookupMap, productVersionMap);

    console.log('🎉 Shop data import completed successfully!');

  } catch (error) {
    console.error('❌ Import failed:', error);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

// Run the import
importShopData();
