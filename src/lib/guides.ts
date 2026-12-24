import type { Lang } from './model'

type Copy = {
  title: string
  summary: string
  steps: [string, string][]
  check: string
  action: string
}
export type Guide = {
  slug: string
  path: string
  related: [string, string]
  sample?: boolean
} & Record<Lang, Copy>
export const guides: Guide[] = [
  {
    slug: 'setup',
    related: ['licence-details', 'website-options'],
    path: '/dashboard/store',
    en: {
      title: 'Set up your pharmacy website',
      summary:
        'Add the pharmacy’s licence, pharmacist and contact details. Check the private preview in English and Hindi before publishing your website.',
      steps: [
        [
          'Choose a public number',
          'Sign in with the owner account. Decide who can take calls at the counter, then enter that number in Store details. Keep a personal sign-in number separate unless the owner wants customers to use it.',
        ],
        [
          'Choose the address carefully',
          'Check the link suggested under your shop name. You can change it before saving. Use 3–40 English letters, numbers or hyphens. Start with a letter or number. The link stays the same after you save.',
        ],
        [
          'Complete the store details',
          'Enter the premises address, district, holder, licences and pharmacist record. Get permission to publish the details and portrait. Select hospital mode only after deciding whether customers should see the two prices.',
        ],
        [
          'Check the private preview',
          'Choose a layout in Appearance. Open the preview on a narrow screen in English and Hindi. Read the licence numbers, call number and premises address back against the original records. Check how the medicine list looks even if stock is still empty.',
        ],
        [
          'Publish the website',
          'With an active trial or paid plan and a reviewed profile, use the owner’s publish control. Open the public page signed out before printing the QR code.',
        ],
      ],
      check:
        'After changing identity details, check review and publication status again. Saving the profile returns the store to draft.',
      action: 'Open store details',
    },
    hi: {
      title: 'फ़ार्मेसी की वेबसाइट तैयार करें',
      summary:
        'लाइसेंस, फ़ार्मासिस्ट और दुकान के संपर्क का विवरण भरें। वेबसाइट प्रकाशित करने से पहले हिंदी और अंग्रेज़ी में उसका निजी पूर्वावलोकन देखें।',
      steps: [
        [
          'दुकान का सार्वजनिक नंबर चुनें',
          'मालिक के खाते से साइन इन करें। काउंटर पर जो फ़ोन उठाता है उसका नंबर दुकान के विवरण में भरें। निजी लॉगिन नंबर तभी दें जब मालिक उसे ग्राहकों के साथ साझा करना चाहता हो।',
        ],
        [
          'वेबसाइट का पता ध्यान से चुनें',
          'दुकान के नाम से बने लिंक को जाँचें। चाहें तो बदल लें। अंग्रेज़ी के अक्षर, अंक और हाइफ़न मिलाकर 3 से 40 अक्षर रखें। शुरुआत अक्षर या अंक से करें। सेव करने के बाद लिंक नहीं बदलेगा।',
        ],
        [
          'दुकान का विवरण पूरा करें',
          'परिसर का पता, ज़िला, लाइसेंस धारक, लाइसेंस और फ़ार्मासिस्ट की जानकारी भरें। विवरण और फ़ोटो सार्वजनिक करने की अनुमति लें। अस्पताल मोड चुनने से पहले तय करें कि दोनों मूल्य ग्राहकों को दिखाने हैं या नहीं।',
        ],
        [
          'निजी पूर्वावलोकन देखें',
          'डिज़ाइन चुनें। छोटे फ़ोन पर हिंदी और अंग्रेज़ी में पूर्वावलोकन खोलें। लाइसेंस नंबर, फ़ोन और पता मूल रिकॉर्ड से मिलाएँ। दवाओं की सूची खाली है तो वह भी जाँचें।',
        ],
        [
          'दुकान प्रकाशित करें',
          'प्रोफ़ाइल की समीक्षा और सक्रिय ट्रायल या भुगतान वाले प्लान के बाद मालिक दुकान प्रकाशित कर सकता है। QR कोड छापने से पहले लॉग आउट करके सार्वजनिक पेज खोलें।',
        ],
      ],
      check:
        'पहचान संबंधी जानकारी बदलकर सहेजने पर दुकान फिर ड्राफ़्ट हो जाती है। समीक्षा और प्रकाशन की स्थिति दोबारा जाँचें।',
      action: 'दुकान का विवरण खोलें',
    },
  },
  {
    slug: 'stock-import',
    related: ['weekly-stock-check', 'hospital-prices'],
    path: '/dashboard/stock',
    sample: true,
    en: {
      title: 'Import pharmacy stock from Marg or Excel',
      summary:
        'A confirmed XLSX, XLS or CSV import replaces your pharmacy’s stock list. Export all categories and review missing medicines before saving.',
      steps: [
        [
          'Export the full list',
          'In Marg or your billing software, choose the current stock report for one premises. Clear category and supplier filters. Export the report to a spreadsheet. This is a one-time file transfer. Later changes need another export.',
        ],
        [
          'Prepare the first sheet',
          'Keep the headings within the first 25 rows. Paste values into a clean file to remove formulas, macros and external links. Use up to 5 MB and 20,000 product rows, within your plan limit. Omit customer and patient records.',
        ],
        [
          'Match columns',
          'Choose “Upload a file”. Select Item or Particulars for the name, Closing balance for quantity, Unit for pack and Company for manufacturer. Include a separate strength column if the name lacks it. Leave MRP unmapped unless it is your actual sale price.',
        ],
        [
          'Check batches and blanks',
          'Two matching batches with 3 and 5 units become 8 when the name, strength, pack, manufacturer and prices agree. Correct ambiguous duplicates in your source file. Zero shows unavailable. A blank quantity stays unknown.',
        ],
        [
          'Review and confirm',
          'Open Removed to check for a filtered export. If your old list had 84 items, five additions and two removals leave 87. Confirm the removals only after reconciling the totals.',
        ],
      ],
      check:
        'Try the sample CSV on a private test shop. It has five fictional entries, including one zero and one unknown quantity. Cancel before saving if the list belongs to a real shop.',
      action: 'Open stock',
    },
    hi: {
      title: 'Marg या Excel से फ़ार्मेसी का स्टॉक आयात करें',
      summary:
        'XLSX, XLS या CSV का आयात पक्का करने पर पुरानी स्टॉक सूची बदल जाती है। सभी श्रेणियाँ निर्यात करें और सहेजने से पहले हटने वाली दवाएँ जाँचें।',
      steps: [
        [
          'पूरी सूची निर्यात करें',
          'Marg या बिलिंग सॉफ़्टवेयर से एक परिसर की मौजूदा स्टॉक रिपोर्ट चुनें। श्रेणी और सप्लायर के फ़िल्टर हटाकर फ़ाइल बनाएँ। यह एक बार का आयात है। बाद के बदलाव के लिए नई फ़ाइल चाहिए।',
        ],
        [
          'पहली शीट तैयार करें',
          'पहली 25 पंक्तियों में शीर्षक रखें। फ़ॉर्मूले, मैक्रो और बाहरी लिंक हटाने के लिए नई फ़ाइल में केवल मान पेस्ट करें। प्लान की सीमा के भीतर अधिकतम 5 MB और 20,000 दवा पंक्तियाँ रखें। मरीज़ और ग्राहक की जानकारी हटाएँ।',
        ],
        [
          'कॉलम मिलाएँ',
          '“फ़ाइल डालें” चुनें। नाम के लिए Item या Particulars, मात्रा के लिए Closing balance, पैक के लिए Unit और निर्माता के लिए Company चुनें। नाम में स्ट्रेंथ न हो तो अलग कॉलम चुनें। MRP को बिक्री मूल्य तभी चुनें जब उसी पर बिक्री होती हो।',
        ],
        [
          'बैच और खाली मात्रा जाँचें',
          'नाम, स्ट्रेंथ, पैक, निर्माता और मूल्य एक जैसे हों तो 3 और 5 इकाइयों के बैच मिलकर 8 बनते हैं। दोहराई गई अस्पष्ट पंक्तियाँ मूल फ़ाइल में सुधारें। शून्य अनुपलब्ध है और खाली मात्रा अज्ञात।',
        ],
        [
          'बदलाव की पुष्टि करें',
          'हटने वाली दवाएँ जाँचें। पुरानी सूची में 84 दवाएँ थीं, 5 नई आईं और 2 हटीं तो अब 87 होंगी। कुल मिलाने के बाद ही पुष्टि करें।',
        ],
      ],
      check:
        'निजी परीक्षण दुकान में नमूना CSV आज़माएँ। पाँच काल्पनिक प्रविष्टियों में एक मात्रा शून्य और एक अज्ञात है। असली दुकान में नमूना सहेजने से पहले रद्द करें।',
      action: 'स्टॉक खोलें',
    },
  },
  {
    slug: 'hospital-prices',
    related: ['stock-import', 'weekly-stock-check'],
    path: '/dashboard/stock',
    sample: true,
    en: {
      title: 'Check PTR and PTC for a hospital pharmacy',
      summary:
        'In hospital mode, Pharmly shows purchase (PTR) and sale (PTC) prices only when both are recorded. Check that they cover the same pack.',
      steps: [
        [
          'Confirm who should see prices',
          'Ask the person responsible for the pharmacy to confirm the appropriate disclosure. In retail mode customers see availability only. In hospital mode a complete price pair can become public for every listed product. Review existing stock before publishing a mode change.',
        ],
        [
          'Use comparable amounts',
          'PTR means the purchase price to the retailer. PTC means the actual price to the consumer. Check both refer to the same pack and strength. If your purchase record is per carton and the sale record per strip, get verified per-strip amounts first.',
        ],
        [
          'Enter rupees and paise',
          'For a fictional pack purchased for ₹12.25 and sold for ₹18, enter 12.25 in PTR and 18.00 in PTC. Use the purchase rate and sale rate columns on import. MRP can differ from the sale price.',
        ],
        [
          'Resolve missing pairs',
          'Filter by Needs attention. If one amount is missing, the medicine stays listed with neither price shown. Edit the medicine when both amounts are known. Leave an unknown price blank.',
        ],
      ],
      check:
        'Use the private preview to check a priced pack and an incomplete pair. Confirm the public store after publishing. Never infer a disclosure obligation from a software setting.',
      action: 'Review stock prices',
    },
    hi: {
      title: 'अस्पताल फ़ार्मेसी में PTR और PTC जाँचें',
      summary:
        'अस्पताल मोड में खरीद मूल्य (PTR) और बिक्री मूल्य (PTC) तभी दिखते हैं जब दोनों दर्ज हों। जाँचें कि दोनों एक ही पैक के हैं।',
      steps: [
        [
          'तय करें कि किसे मूल्य दिखने चाहिए',
          'फ़ार्मेसी के ज़िम्मेदार व्यक्ति से प्रकाशन की पुष्टि लें। खुदरा मोड में ग्राहक केवल उपलब्धता देखते हैं। अस्पताल मोड में हर दवा के दोनों मूल्य दर्ज हों तो वे सार्वजनिक हो सकते हैं। मोड बदलकर प्रकाशित करने से पहले मौजूदा स्टॉक जाँचें।',
        ],
        [
          'एक ही पैक के मूल्य लें',
          'PTR खुदरा विक्रेता का खरीद मूल्य है। PTC ग्राहक से लिया गया वास्तविक बिक्री मूल्य है। दोनों एक ही पैक और स्ट्रेंथ के हों। खरीद कार्टन में और बिक्री स्ट्रिप में हो तो पहले प्रति स्ट्रिप सत्यापित मूल्य लें।',
        ],
        [
          'रुपये और पैसे लिखें',
          'उदाहरण के लिए एक काल्पनिक पैक ₹12.25 में खरीदा और ₹18 में बेचा तो PTR में 12.25 और PTC में 18.00 भरें। आयात करते समय खरीद दर और बिक्री दर के कॉलम चुनें। MRP और बिक्री मूल्य अलग हो सकते हैं।',
        ],
        [
          'अधूरे मूल्य सुधारें',
          'ध्यान दें फ़िल्टर खोलें। एक मूल्य गायब हो तो दवा सूची में रहेगी लेकिन कोई मूल्य नहीं दिखेगा। दोनों राशि मिलने पर दवा का विवरण बदलें। अज्ञात मूल्य खाली रखें।',
        ],
      ],
      check:
        'निजी पूर्वावलोकन में पूरे और अधूरे मूल्य वाले पैक जाँचें। प्रकाशन के बाद सार्वजनिक दुकान देखें। सॉफ़्टवेयर की सेटिंग से कानूनी दायित्व तय नहीं होते।',
      action: 'स्टॉक के मूल्य जाँचें',
    },
  },
  {
    slug: 'counter-qr',
    related: ['maps-directions', 'weekly-stock-check'],
    path: '/dashboard/qr',
    en: {
      title: 'Print and test your pharmacy QR code',
      summary:
        'The counter QR code opens your published pharmacy website. Print an A4 poster and scan it on a second phone before putting it on display.',
      steps: [
        [
          'Open the published shop',
          'Open QR code & poster in your dashboard. If the code is missing, check publication, plan and licence status first. Choose the language you want visitors to open first. Customers can switch languages on the page.',
        ],
        [
          'Verify the link',
          'Open the destination and read the shop name, full address and phone number. A local test code works only on the test computer. Share a code only after checking its public address on another device.',
        ],
        [
          'Make a test print',
          'Use the print button for A4 or save as PDF. For a separate sign, download the PNG at its original resolution. Preserve the white space on all four sides. Keep logos and stickers clear of the code.',
        ],
        [
          'Scan the physical copy',
          'Place the sign upright where it avoids glare. Try two phones at counter distance. Check that both open the correct shop without signing in. Search for one listed pack and try the directions link.',
        ],
      ],
      check:
        'Changing stock leaves the shop address intact. If an older print stops opening the medicine list, check the plan and publication status before replacing the sign.',
      action: 'Open QR code and poster',
    },
    hi: {
      title: 'फ़ार्मेसी का QR कोड छापें और जाँचें',
      summary:
        'QR कोड से आपकी फ़ार्मेसी की प्रकाशित वेबसाइट खुलती है। A4 पोस्टर छापें और काउंटर पर लगाने से पहले दूसरे फ़ोन से स्कैन करें।',
      steps: [
        [
          'प्रकाशित दुकान खोलें',
          'डैशबोर्ड से QR कोड और पोस्टर खोलें। कोड न दिखे तो पहले प्रकाशन, प्लान और लाइसेंस की स्थिति जाँचें। वह भाषा चुनें जिसमें पेज पहले खुले। ग्राहक पेज पर भाषा बदल सकते हैं।',
        ],
        [
          'लिंक की जाँच करें',
          'लिंक खोलकर दुकान का नाम, पूरा पता और फ़ोन पढ़ें। स्थानीय परीक्षण कोड केवल परीक्षण वाले कंप्यूटर पर चलेगा। सार्वजनिक पता दूसरे फ़ोन पर जाँचकर ही कोड साझा करें।',
        ],
        [
          'एक प्रति छापें',
          'प्रिंट बटन से A4 चुनें या PDF सहेजें। अलग बोर्ड के लिए PNG मूल आकार में डाउनलोड करें। कोड के चारों ओर सफ़ेद जगह बनाए रखें। उस पर लोगो या स्टिकर न लगाएँ।',
        ],
        [
          'छपी प्रति स्कैन करें',
          'पोस्टर सीधा रखें और रोशनी की चमक से बचाएँ। काउंटर जितनी दूरी से दो फ़ोन पर जाँचें। दोनों पर बिना लॉगिन सही दुकान खुले। एक दवा का पैक खोजें और रास्ते का लिंक खोलें।',
        ],
      ],
      check:
        'स्टॉक बदलने पर दुकान का पता वही रहता है। पुराना कोड सूची न खोले तो नया पोस्टर बनाने से पहले प्लान और प्रकाशन जाँचें।',
      action: 'QR कोड और पोस्टर खोलें',
    },
  },
  {
    slug: 'licence-details',
    related: ['pharmacist-profile', 'setup'],
    path: '/dashboard/store',
    en: {
      title: 'Add drug licence details to a pharmacy website',
      summary:
        'Use a separate row for each drug licence. Copy leading zeros, the form and the expiry date from the original record for that pharmacy.',
      steps: [
        [
          'Start with the right record',
          'Use the current record for this exact premises. Compare the building, street and district before copying the holder’s name. For a chain, work on one location at a time.',
        ],
        [
          'Copy each identifier exactly',
          'Keep leading zeros, slashes, hyphens and letters. A fictional number such as AB/0042-X should retain both zeros. If Excel changed a number to a date or removed digits, return to the original record.',
        ],
        [
          'Keep forms separate',
          'Use a separate licence row for each form. Match each number to its own expiry date and check the day, month and year. The profile form expects a future expiry date. Ask support before entering a record that does not fit these fields.',
        ],
        [
          'Check before publishing',
          'Compare the preview with the source a second time. Make sure the licence holder and the pharmacist each appear under the correct heading. Keep scans and personal identity documents out of the portrait upload.',
        ],
      ],
      check:
        'An expired licence can pause the public listing. If a renewal is pending, ask your local authority for the current record. Never enter a guessed date to clear the form.',
      action: 'Review licences',
    },
    hi: {
      title: 'फ़ार्मेसी की वेबसाइट पर ड्रग लाइसेंस का विवरण भरें',
      summary:
        'हर ड्रग लाइसेंस के लिए अलग पंक्ति रखें। उसी दुकान के मूल रिकॉर्ड से नंबर, फ़ॉर्म और समाप्ति तिथि भरें। नंबर के शुरुआती शून्य भी लिखें।',
      steps: [
        [
          'सही रिकॉर्ड लें',
          'इसी परिसर का मौजूदा रिकॉर्ड लें। धारक का नाम भरने से पहले इमारत, सड़क और ज़िला जाँचें। कई शाखाएँ हों तो एक बार में एक दुकान खोलें।',
        ],
        [
          'पहचान नंबर ठीक वैसे ही लिखें',
          'शुरुआती शून्य, स्लैश, हाइफ़न और अक्षर बनाए रखें। जैसे काल्पनिक नंबर AB/0042-X में दोनों शून्य रहेंगे। Excel में नंबर तारीख बन गया हो या अंक हट गए हों तो मूल रिकॉर्ड देखें।',
        ],
        [
          'हर फ़ॉर्म अलग रखें',
          'हर फ़ॉर्म के लिए अलग लाइसेंस पंक्ति लें। सही नंबर के साथ उसकी समाप्ति तिथि रखें। दिन, महीना और साल जाँचें। प्रोफ़ाइल में भविष्य की समाप्ति तिथि चाहिए। रिकॉर्ड इस ढाँचे में न आए तो पहले सहायता लें।',
        ],
        [
          'प्रकाशन से पहले जाँचें',
          'पूर्वावलोकन को मूल रिकॉर्ड से फिर मिलाएँ। लाइसेंस धारक और फ़ार्मासिस्ट के नाम सही जगह हों। फ़ोटो में स्कैन किए हुए प्रमाणपत्र या पहचान दस्तावेज़ न डालें।',
        ],
      ],
      check:
        'लाइसेंस की अवधि पूरी होने पर सार्वजनिक सूची रुक सकती है। नवीनीकरण लंबित हो तो स्थानीय प्राधिकरण से मौजूदा रिकॉर्ड माँगें। अनुमान से तारीख न भरें।',
      action: 'लाइसेंस जाँचें',
    },
  },
  {
    slug: 'pharmacist-profile',
    related: ['licence-details', 'setup'],
    path: '/dashboard/store',
    en: {
      title: 'Prepare the pharmacist profile and portrait',
      summary:
        'Get the pharmacist’s permission before publishing their name, registration number, council and photo. Use a JPG or PNG portrait up to 5 MB.',
      steps: [
        [
          'Confirm permission',
          'Explain where the portrait, name, registration number and council will appear. Ask the pharmacist for permission to publish them and check the spelling they use in their registration record.',
        ],
        [
          'Copy the registration details',
          'Enter the council name and registration number as issued. These fields describe the pharmacist. Enter the pharmacy’s licence separately. Add a qualification only if the wording is accurate and approved for display.',
        ],
        [
          'Choose a clear portrait',
          'Use a recent JPG or PNG up to 5 MB and 20 megapixels. Choose a plain background and leave room around the face. Crop out other people, prescriptions, computer screens and ID cards before uploading.',
        ],
        [
          'Check both language views',
          'Save the profile and open the private preview. Confirm that the portrait belongs to the named pharmacist and the complete registration number is legible on a phone. Proper names and registration codes should stay unchanged.',
        ],
      ],
      check:
        'If the person responsible changes, review the published profile promptly. Replace the old details and portrait together and check the review status before publishing again.',
      action: 'Open pharmacist details',
    },
    hi: {
      title: 'फ़ार्मासिस्ट की प्रोफ़ाइल और फ़ोटो तैयार करें',
      summary:
        'नाम, पंजीकरण नंबर, परिषद और फ़ोटो सार्वजनिक करने से पहले फ़ार्मासिस्ट की अनुमति लें। 5 MB तक की JPG या PNG फ़ोटो चुनें।',
      steps: [
        [
          'अनुमति लें',
          'बताएँ कि फ़ोटो, नाम, पंजीकरण नंबर और परिषद कहाँ दिखेंगे। फ़ार्मासिस्ट से इन्हें सार्वजनिक करने की अनुमति लें और पंजीकरण के अनुसार नाम की वर्तनी जाँचें।',
        ],
        [
          'पंजीकरण का विवरण लिखें',
          'परिषद का नाम और पंजीकरण नंबर मूल रिकॉर्ड के अनुसार भरें। ये फ़ार्मासिस्ट के विवरण हैं। दुकान का लाइसेंस अलग भरें। योग्यता तभी लिखें जब सही शब्द और प्रकाशन की अनुमति दोनों हों।',
        ],
        [
          'साफ़ फ़ोटो चुनें',
          'हाल की JPG या PNG फ़ोटो लें। सीमा 5 MB और 20 मेगापिक्सेल है। सादी पृष्ठभूमि रखें और चेहरे के चारों ओर जगह छोड़ें। अन्य लोग, पर्चे, कंप्यूटर स्क्रीन और पहचान पत्र फ़ोटो से हटा दें।',
        ],
        [
          'दोनों भाषाओं में देखें',
          'प्रोफ़ाइल सहेजकर निजी पूर्वावलोकन खोलें। सही व्यक्ति की फ़ोटो और पूरा पंजीकरण नंबर फ़ोन पर पढ़ने योग्य हो। दोनों भाषाओं में नाम और पंजीकरण कोड एक जैसे रहें।',
        ],
      ],
      check:
        'ज़िम्मेदार फ़ार्मासिस्ट बदलने पर सार्वजनिक प्रोफ़ाइल जल्द जाँचें। पुराने विवरण और फ़ोटो साथ बदलें। फिर प्रकाशित करने से पहले समीक्षा की स्थिति देखें।',
      action: 'फ़ार्मासिस्ट का विवरण खोलें',
    },
  },
  {
    slug: 'weekly-stock-check',
    related: ['stock-import', 'counter-qr'],
    path: '/dashboard/stock',
    en: {
      title: 'Check and update pharmacy stock each week',
      summary:
        'Confirm a complete stock import or review the whole list manually to update the last check date. Editing one medicine leaves that date unchanged.',
      steps: [
        [
          'Pick a regular time',
          'Choose a quieter point in the week. Assign one person to finish the check. Open Stock and note the last full check date and list size. The dashboard flags the next check after seven days.',
        ],
        [
          'Reconcile the complete list',
          'With billing software, export every category and check the report date. For a manual list, inspect each page and edit incorrect entries. Mark a known stockout as zero. Leave a quantity blank if it still needs checking.',
        ],
        [
          'Review unexpected differences',
          'A missing pack will disappear after a full import. If several entries from one supplier are missing, check report filters first. If the preview has expired or a colleague has edited stock, review the new comparison before confirming.',
        ],
        [
          'Refresh the date',
          'A confirmed file import updates the full check date. Individual edits keep the old date. After reviewing a manual list, choose Confirm full list, acknowledge the check and update the date.',
        ],
      ],
      check:
        'Look for the new date in Stock and on the public medicine list. After fourteen days without a full check the public page warns customers to call and confirm availability.',
      action: 'Start a stock check',
    },
    hi: {
      title: 'हर हफ़्ते फ़ार्मेसी का स्टॉक जाँचें और अपडेट करें',
      summary:
        'पूरी स्टॉक फ़ाइल का आयात पक्का करें या हाथ से पूरी सूची जाँचकर पुष्टि करें। सिर्फ़ एक दवा का विवरण बदलने से पिछली जाँच की तारीख नहीं बदलती।',
      steps: [
        [
          'एक समय तय करें',
          'सप्ताह में कम भीड़ वाला समय चुनें। पूरी जाँच की ज़िम्मेदारी एक व्यक्ति को दें। स्टॉक में पिछली पूरी जाँच की तारीख और दवाओं की संख्या देखें। सात दिन बाद डैशबोर्ड पर अगली जाँच का संकेत आता है।',
        ],
        [
          'पूरी सूची मिलाएँ',
          'बिलिंग सॉफ़्टवेयर से सभी श्रेणियाँ निर्यात करें और रिपोर्ट की तारीख जाँचें। हाथ से सूची बनाते हैं तो हर पेज देखकर ग़लतियाँ सुधारें। स्टॉक ख़त्म होने पर शून्य भरें। मात्रा की पुष्टि बाकी हो तो खाली छोड़ें।',
        ],
        [
          'अप्रत्याशित बदलाव जाँचें',
          'पूरे आयात में गायब पैक सूची से हट जाएगा। एक सप्लायर की कई दवाएँ गायब हों तो फ़िल्टर जाँचें। पूर्वावलोकन की अवधि पूरी हुई हो या किसी ने स्टॉक बदला हो तो पुष्टि से पहले नई तुलना देखें।',
        ],
        [
          'तारीख बदलें',
          'फ़ाइल आयात की पुष्टि से पूरी जाँच की तारीख बदलती है। एक दवा के बदलाव पर पुरानी तारीख रहती है। हाथ से पूरी सूची जाँचने के बाद पूरी सूची की पुष्टि चुनें, जाँच स्वीकार करें और तारीख बदलें।',
        ],
      ],
      check:
        'स्टॉक और सार्वजनिक दवा सूची पर नई तारीख देखें। चौदह दिन तक पूरी जाँच न होने पर ग्राहकों को फ़ोन करके उपलब्धता जाँचने की चेतावनी दिखती है।',
      action: 'स्टॉक की जाँच शुरू करें',
    },
  },
  {
    slug: 'website-options',
    related: ['setup', 'stock-import'],
    path: '/pricing',
    en: {
      title: 'Hosted or independent pharmacy website?',
      summary:
        'Pharmly hosts the site and your pharmacy maintains its stock. Compare annual costs, account access and what happens to printed QR codes if you switch.',
      steps: [
        [
          'List the tasks at your counter',
          'Write down how staff update stock, how customers find the address and who handles corrections. Test those tasks on a phone. Check Hindi labels, long medicine names, missing quantities and a second pack of the same product.',
        ],
        [
          'Identify who owns each task',
          'On Pharmly, the shop uses a hosted dashboard, managed store address and predefined layouts. The owner still maintains the profile, prices and stock. For an independent site, assign responsibility for the domain, hosting, software updates, access recovery and backups.',
        ],
        [
          'Compare the full annual cost',
          'For the hosted option, check the plan’s medicine limit, staff access, history and renewal cost. For a separate website, request a written estimate for initial work and ongoing changes, including urgent corrections.',
        ],
        [
          'Check how you would leave',
          'Ask how to transfer the address, get a copy of store information and retire a printed code. Keep original licence records and stock exports under your control. A hosted plan can expire while posters are still on display.',
        ],
      ],
      check:
        'Try one complete update before choosing. Ask a second person to find a medicine, confirm the date and locate the shop using the public page.',
      action: 'Compare Pharmly plans',
    },
    hi: {
      title: 'फ़ार्मेसी के लिए होस्टेड या स्वतंत्र वेबसाइट?',
      summary:
        'Pharmly वेबसाइट होस्ट करता है और आप स्टॉक संभालते हैं। सालाना खर्च और खातों की पहुँच की तुलना करें। सेवा बदलने पर छपे QR कोड का क्या होगा, यह भी जाँचें।',
      steps: [
        [
          'काउंटर के काम लिखें',
          'कर्मचारी स्टॉक कैसे बदलते हैं, ग्राहक पता कैसे खोजते हैं और ग़लतियाँ कौन सुधारता है, यह लिखें। फ़ोन पर इन्हें आज़माएँ। हिंदी शीर्षक, लंबे नाम, अज्ञात मात्रा और एक ही दवा के दो पैक जाँचें।',
        ],
        [
          'ज़िम्मेदारी तय करें',
          'Pharmly में होस्टेड डैशबोर्ड, सेवा द्वारा दिया गया पता और तैयार डिज़ाइन मिलते हैं। प्रोफ़ाइल, मूल्य और स्टॉक मालिक संभालता है। स्वतंत्र वेबसाइट के लिए डोमेन, होस्टिंग, सॉफ़्टवेयर अपडेट, खाता रिकवरी और बैकअप की ज़िम्मेदारी तय करें।',
        ],
        [
          'पूरे साल का खर्च देखें',
          'होस्टेड विकल्प में दवा सीमा, कर्मचारी खाते, इतिहास और नवीनीकरण का शुल्क देखें। अलग वेबसाइट के लिए शुरुआत, नियमित बदलाव और ज़रूरी सुधार का लिखित अनुमान लें।',
        ],
        [
          'सेवा बदलने का तरीका जाँचें',
          'पता स्थानांतरित करने, विवरण की प्रति लेने और पुराने पोस्टर हटाने का तरीका पूछें। लाइसेंस के मूल रिकॉर्ड और स्टॉक फ़ाइलें अपने पास रखें। काउंटर पर पोस्टर लगे रहते हुए भी प्लान समाप्त हो सकता है।',
        ],
      ],
      check:
        'निर्णय से पहले एक बार पूरा अपडेट आज़माएँ। दूसरे व्यक्ति से सार्वजनिक पेज पर दवा, तारीख और पता ढूँढने के लिए कहें।',
      action: 'Pharmly के प्लान मिलाएँ',
    },
  },
  {
    slug: 'maps-directions',
    related: ['setup', 'counter-qr'],
    path: '/dashboard/store',
    en: {
      title: 'Check your pharmacy address on Google Maps',
      summary:
        'Pharmly uses the pharmacy’s public address for directions. Check the entrance on a phone and correct the address or the map pin if needed.',
      steps: [
        [
          'Start with the premises address',
          'In Store details, enter the building or shop number, street, locality, city and PIN code. Select the correct district. For a hospital, name the relevant gate or block if it is part of the public address.',
        ],
        [
          'Keep the destination unambiguous',
          'Use a stable street or building name. Directions use the public address. A map service can match a short address to another locality or a nearby shop. Keep private home addresses and personal directions out of this field.',
        ],
        [
          'Test from outside the shop',
          'Open the customer page on a phone and use the directions link. Check the destination before starting navigation. Ask a colleague approaching from another street to identify the correct entrance and compare the map with the posted address.',
        ],
        [
          'Correct the right record',
          'If the displayed address is wrong, correct it in Store details, check review status and publish again. If the text is accurate but the map pin is wrong, request a correction from the map provider. Editing Pharmly does not update a separate business listing.',
        ],
      ],
      check:
        'Keep an answered public phone number on the page. A customer who reaches the wrong gate needs a way to ask for directions.',
      action: 'Review the public address',
    },
    hi: {
      title: 'Google Maps पर फ़ार्मेसी का पता जाँचें',
      summary:
        'Pharmly रास्ता दिखाने के लिए दुकान के सार्वजनिक पते का उपयोग करता है। फ़ोन पर सही प्रवेश द्वार जाँचें। ज़रूरत के अनुसार पता या नक्शे का पिन सुधारें।',
      steps: [
        [
          'परिसर का पता भरें',
          'दुकान के विवरण में इमारत या दुकान नंबर, सड़क, मोहल्ला, शहर और पिन कोड लिखें। सही ज़िला चुनें। अस्पताल के सार्वजनिक पते में गेट या ब्लॉक हो तो उसे भी लिखें।',
        ],
        [
          'पता स्पष्ट रखें',
          'सड़क या इमारत का स्थायी नाम लिखें। रास्ते के लिए सार्वजनिक पते का उपयोग होता है। छोटे पते से नक्शे में दूसरी जगह या पास की दुकान मिल सकती है। घर का निजी पता या व्यक्तिगत निर्देश यहाँ न दें।',
        ],
        [
          'दुकान के बाहर से जाँचें',
          'फ़ोन पर ग्राहक का पेज खोलें और रास्ते का लिंक दबाएँ। निकलने से पहले मंज़िल जाँचें। किसी सहकर्मी को दूसरी सड़क से आकर सही द्वार और बोर्ड पर लिखा पता मिलाने को कहें।',
        ],
        [
          'सही रिकॉर्ड सुधारें',
          'दिख रहा पता ग़लत है तो दुकान के विवरण में सुधार करें, समीक्षा की स्थिति देखें और फिर प्रकाशित करें। पता सही है लेकिन नक्शे पर निशान ग़लत है तो नक्शा सेवा से सुधार माँगें। Pharmly का बदलाव दूसरी बिज़नेस लिस्टिंग में नहीं पहुँचता।',
        ],
      ],
      check:
        'पेज पर ऐसा सार्वजनिक नंबर रखें जिस पर कोई फ़ोन उठाता हो। ग़लत गेट तक पहुँचा ग्राहक रास्ता पूछ सकेगा।',
      action: 'सार्वजनिक पता जाँचें',
    },
  },
]
