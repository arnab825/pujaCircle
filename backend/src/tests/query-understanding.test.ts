import assert from 'node:assert/strict';
import { queryUnderstandingService } from '@/services/query-understanding.service.js';
import { buildServiceEmbeddingText } from '@/utils/embedding-text.js';

async function runQueryUnderstandingTests() {
  console.log('\n--- 🌐 PujaCircle Bilingual Query Understanding Tests ---');

  // Group 1: Durga Puja in Salt Lake under 5000 (EN, BN, Romanized BN)
  console.log('✔ Test 1: English — Bengali priest for Durga Puja in Salt Lake under 5000');
  const q1 = await queryUnderstandingService.understandQuery(
    'Find a Bengali priest for Durga Puja in Salt Lake under 5000.'
  );
  assert.deepEqual(q1.detectedLanguages, ['en']);
  assert.equal(q1.isMixedLanguage, false);
  assert.equal(q1.intent.priestLanguage, 'Bengali');
  assert.equal(q1.intent.ceremonyName, 'Durga Puja');
  assert.equal(q1.intent.area, 'Salt Lake');
  assert.equal(q1.intent.city, 'Kolkata');
  assert.equal(q1.intent.maxBudget, 5000);
  assert.equal(q1.fieldStatus.priestLanguage, 'detected');

  console.log('✔ Test 2: Bengali script — সল্টলেকে ৫০০০ টাকার মধ্যে দুর্গাপূজার পুরোহিত চাই।');
  const q2 = await queryUnderstandingService.understandQuery(
    'সল্টলেকে ৫০০০ টাকার মধ্যে দুর্গাপূজার পুরোহিত চাই।'
  );
  assert.deepEqual(q2.detectedLanguages, ['bn']);
  assert.equal(q2.intent.ceremonyName, 'Durga Puja');
  assert.equal(q2.intent.area, 'Salt Lake');
  assert.equal(q2.intent.city, 'Kolkata');
  assert.equal(q2.intent.maxBudget, 5000);
  // CRITICAL: Must NOT assume Bengali priest language from Bengali user script
  assert.equal(q2.intent.priestLanguage, undefined);
  assert.equal(q2.fieldStatus.priestLanguage, 'missing');

  console.log('✔ Test 3: Romanized Bengali — Salt Lake e 5000 takar modhye Durga Pujor purohit chai.');
  const q3 = await queryUnderstandingService.understandQuery(
    'Salt Lake e 5000 takar moddhe Durga Pujor purohit chai.'.replace('moddhe', 'modhye')
  );
  assert.ok(q3.detectedLanguages.includes('roman_bn'));
  assert.equal(q3.intent.ceremonyName, 'Durga Puja');
  assert.equal(q3.intent.area, 'Salt Lake');
  assert.equal(q3.intent.maxBudget, 5000);
  assert.equal(q3.intent.priestLanguage, undefined);
  assert.equal(q3.fieldStatus.priestLanguage, 'missing');

  // Group 2: Hindi-speaking priest for Griha Pravesh in Kolkata (EN, BN, Romanized BN)
  console.log('✔ Test 4: English — Hindi-speaking priest for Griha Pravesh in Kolkata');
  const q4 = await queryUnderstandingService.understandQuery(
    'Hindi-speaking priest for Griha Pravesh in Kolkata.'
  );
  assert.equal(q4.intent.priestLanguage, 'Hindi');
  assert.equal(q4.intent.ceremonyName, 'Griha Pravesh');
  assert.equal(q4.intent.city, 'Kolkata');

  console.log('✔ Test 5: Bengali script — কলকাতায় হিন্দিভাষী গৃহপ্রবেশের পুরোহিত চাই।');
  const q5 = await queryUnderstandingService.understandQuery(
    'কলকাতায় হিন্দিভাষী গৃহপ্রবেশের পুরোহিত চাই।'
  );
  assert.deepEqual(q5.detectedLanguages, ['bn']);
  assert.equal(q5.intent.priestLanguage, 'Hindi');
  assert.equal(q5.intent.ceremonyName, 'Griha Pravesh');
  assert.equal(q5.intent.city, 'Kolkata');

  console.log('✔ Test 6: Romanized Bengali — Kolkata te Hindi bhashi griha probesh er purohit chai.');
  const q6 = await queryUnderstandingService.understandQuery(
    'Kolkata te Hindi bhashi griha probesh er purohit chai.'
  );
  assert.ok(q6.detectedLanguages.includes('roman_bn'));
  assert.equal(q6.intent.priestLanguage, 'Hindi');
  assert.equal(q6.intent.ceremonyName, 'Griha Pravesh');
  assert.equal(q6.intent.city, 'Kolkata');

  // Cross-language equivalence check (Tests 4, 5, 6 must produce identical canonical fields)
  assert.equal(q4.intent.priestLanguage, q5.intent.priestLanguage);
  assert.equal(q5.intent.priestLanguage, q6.intent.priestLanguage);
  assert.equal(q4.intent.ceremonyName, q5.intent.ceremonyName);
  assert.equal(q5.intent.ceremonyName, q6.intent.ceremonyName);
  assert.equal(q4.intent.city, q5.intent.city);
  assert.equal(q5.intent.city, q6.intent.city);

  // Group 3: Experienced priest near Howrah (EN, BN)
  console.log('✔ Test 7: English — Find an experienced priest near Howrah.');
  const q7 = await queryUnderstandingService.understandQuery(
    'Find an experienced priest near Howrah.'
  );
  assert.equal(q7.intent.city, 'Howrah');
  assert.equal(q7.intent.minExperience, 5);
  assert.equal(q7.fieldStatus.minExperience, 'inferred');
  assert.equal(q7.intent.ceremonyName, undefined);

  console.log('✔ Test 8: Bengali script — হাওড়ায় অভিজ্ঞ পুরোহিত চাই।');
  const q8 = await queryUnderstandingService.understandQuery(
    'হাওড়ায় অভিজ্ঞ পুরোহিত চাই।'
  );
  assert.equal(q8.intent.city, 'Howrah');
  assert.equal(q8.intent.minExperience, 5);
  assert.equal(q8.fieldStatus.minExperience, 'inferred');
  assert.equal(q8.intent.priestLanguage, undefined);

  // Group 4: Saved home address & any puja
  console.log('✔ Test 9: Home address — Show priests for any puja near my home.');
  const q9 = await queryUnderstandingService.understandQuery(
    'Show priests for any puja near my home.'
  );
  assert.equal(q9.intent.ceremonyName, undefined);
  assert.equal(q9.intent.useSavedHomeAddress, true);
  assert.equal(q9.fieldStatus.location, 'inferred');

  // Group 5: Self-correction & Ambiguity clarification
  console.log('✔ Test 10: Self-correction — Search near Salt Lake. Actually, search near Howrah.');
  const q10 = await queryUnderstandingService.understandQuery(
    'Search near Salt Lake. Actually, search near Howrah.'
  );
  assert.equal(q10.intent.city, 'Howrah');
  assert.equal(q10.intent.area, undefined);
  assert.equal(q10.needsClarification, false);

  console.log('✔ Test 11: Ambiguity clarification — Find a priest in Salt Lake or Howrah.');
  const q11 = await queryUnderstandingService.understandQuery(
    'Find a priest in Salt Lake or Howrah.'
  );
  assert.equal(q11.needsClarification, true);
  assert.ok(q11.clarificationPrompt?.includes('Salt Lake'));
  assert.equal(q11.intent.area, undefined);
  assert.equal(q11.intent.city, undefined);

  // Group 6: Mixed Bengali + English query
  console.log('✔ Test 12: Mixed Bengali + English query detection');
  const q12 = await queryUnderstandingService.understandQuery(
    'Salt Lake এ Durga Puja পুরোহিত under 5000'
  );
  assert.equal(q12.isMixedLanguage, true);
  assert.ok(q12.detectedLanguages.includes('bn'));
  assert.ok(q12.detectedLanguages.includes('en'));
  assert.equal(q12.intent.area, 'Salt Lake');
  assert.equal(q12.intent.ceremonyName, 'Durga Puja');
  assert.equal(q12.intent.maxBudget, 5000);

  // Group 7: Multilingual embedding enrichment
  console.log('✔ Test 13: buildServiceEmbeddingText enriches English services with BN/Romanized aliases');
  const enriched = buildServiceEmbeddingText({ serviceName: 'Durga Puja', category: 'festival' });
  assert.ok(enriched.includes('Durga Pujo'));
  assert.ok(enriched.includes('দুর্গাপূজা'));

  // Group 8: Dynamic / unlisted locality extraction & saved-PIN override
  console.log('✔ Test 14: Unlisted locality "Joramandir e 5000 takar modhye purohit chai." overrides saved PIN');
  const { merged, searchIntent } = await queryUnderstandingService.resolveFilterParams({
    q: 'Joramandir e 5000 takar modhye purohit chai.',
    pincode: '713103',
    locality: 'Ichlabad',
  });
  assert.equal(searchIntent.intent.area, 'Joramandir');
  assert.equal(searchIntent.intent.maxBudget, 5000);
  assert.equal(merged.locality, 'Joramandir');
  assert.equal(merged.pincode, undefined);

  console.log('\n🎉 ALL 14 BILINGUAL QUERY UNDERSTANDING TESTS PASSED! (100% OK)');
}

runQueryUnderstandingTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
