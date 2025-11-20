import dotenv from 'dotenv';
dotenv.config();

import { connectDatabase } from './src/database/connection.js';
import { ShopCategory } from './src/database/models/ShopCategory.js';
import { ShopSubcategory } from './src/database/models/ShopSubcategory.js';

// Thứ tự subcategories của Album theo yêu cầu
const albumSubcategoriesOrder = [
  'BLUE VALENTINE',
  'Fe3O4: FORWARD',
  'Fe3O4: STICK OUT',
  'Fe3O4: BREAK',
  'A Midsummer',
  'expérgo',
  'ENTWURF',
  'AD MARE'
];

// Thứ tự subcategories của Merch theo yêu cầu
const merchSubcategoriesOrder = [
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

async function updateSubcategoryPositions() {
  console.log('📝 Updating Album subcategory positions...');

  // Update Album subcategories
  const albumCategory = await ShopCategory.findOne({ name: 'Album' });
  if (!albumCategory) {
    console.log('⚠️  Album category not found');
    return;
  }

  for (let i = 0; i < albumSubcategoriesOrder.length; i++) {
    const subcategoryName = albumSubcategoriesOrder[i];
    const position = i + 1;

    const result = await ShopSubcategory.updateOne(
      { name: subcategoryName, categoryId: albumCategory._id },
      { position: position }
    );

    if (result.matchedCount > 0) {
      console.log(`✅ Updated Album: ${subcategoryName} -> position ${position}`);
    } else {
      console.log(`⚠️  Album subcategory not found: ${subcategoryName}`);
    }
  }

  console.log('📝 Updating Merch subcategory positions...');

  // Update Merch subcategories
  const merchCategory = await ShopCategory.findOne({ name: 'Merch' });
  if (!merchCategory) {
    console.log('⚠️  Merch category not found');
    return;
  }

  for (let i = 0; i < merchSubcategoriesOrder.length; i++) {
    const subcategoryName = merchSubcategoriesOrder[i];
    const position = i + 1;

    const result = await ShopSubcategory.updateOne(
      { name: subcategoryName, categoryId: merchCategory._id },
      { position: position }
    );

    if (result.matchedCount > 0) {
      console.log(`✅ Updated Merch: ${subcategoryName} -> position ${position}`);
    } else {
      console.log(`⚠️  Merch subcategory not found: ${subcategoryName}`);
    }
  }
}

async function main() {
  try {
    await connectDatabase();

    await updateSubcategoryPositions();

    console.log('🎉 All positions updated successfully!');
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    process.exit(0);
  }
}

main();
