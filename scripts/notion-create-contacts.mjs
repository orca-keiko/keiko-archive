import '../bootstrap/load-secrets.mjs';

const NOTION_TOKEN = process.env.NOTION_SECRET_TOKEN_ORCA;
const PARENT_PAGE_ID = '3142b805-5c18-81dc-b87b-e1293cfab49b';

const contacts = [
  { name: 'Daniela Tesfaie', title: 'Head of Content at DTCo', linkedin: 'https://www.linkedin.com/in/daniela-tesfaie/', companyRel: 'Sister-agency (DTCo)', roleRel: 'Collaborator / Team member', context: 'Head of Content at DTCo. Part of the sister agency team that ORCA collaborates with.' },
  { name: 'Josephine Au', title: 'CEO and Founder at Emeri', linkedin: 'https://www.linkedin.com/in/josephine-au-954941a1/', companyRel: 'Prospect (DTC brand)', roleRel: 'Decision-maker (Founder/CEO)', context: 'CEO and Founder of Emeri. DTC brand founder - fits ORCA ICP.' },
  { name: 'Andrew Videira', title: 'CMO at First Day', linkedin: 'https://www.linkedin.com/in/drew-videira-13b15522/', companyRel: 'Prospect (DTC brand)', roleRel: 'Decision-maker (CMO)', context: 'CMO at First Day. Marketing decision-maker who would evaluate ORCA.' },
  { name: 'Nina Dans', title: 'Head of Growth at DTCo', linkedin: 'https://www.linkedin.com/in/nina-dans-ba4761123/', companyRel: 'Sister-agency (DTCo)', roleRel: 'Collaborator / Team member', context: 'Head of Growth at DTCo. Key team member at sister agency.' },
  { name: 'Teo Gonzalez', title: 'Head of AI and BD at Airbyte', linkedin: 'https://www.linkedin.com/in/teo-gonzalez-02730095/', companyRel: 'Technology-partner (Airbyte)', roleRel: 'Champion / Key contact', context: 'Head of AI and BD at Airbyte. Strategic partner contact.' },
  { name: 'Brian Riley', title: 'CEO and Co-founder at Guardian Bikes', linkedin: 'https://www.linkedin.com/in/brianmichaelriley/', companyRel: 'Prospect (DTC brand)', roleRel: 'Decision-maker (Co-founder/CEO)', context: 'CEO and Co-founder of Guardian Bikes. DTC founder.' },
  { name: 'Daniel Toft', title: 'CEO and Co-founder of ORCA | CEO and Founder of DTCo', linkedin: 'https://www.linkedin.com/in/dtco/', companyRel: 'Internal (Co-founder/CEO)', roleRel: 'Decision-maker / Leadership', context: 'Co-founder and CEO of ORCA. Also CEO of DTCo.' },
  { name: 'Matt Missert', title: 'Associate Director of Growth at DTCo', linkedin: 'https://www.linkedin.com/in/matthewmissert/', companyRel: 'Sister-agency (DTCo)', roleRel: 'Collaborator / Team member', context: 'Associate Director of Growth at DTCo. Senior growth role.' }
];

async function createContact(contact) {
  const res = await fetch('https://api.notion.com/v1/pages', {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer ' + NOTION_TOKEN,
      'Notion-Version': '2022-06-28',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      parent: { page_id: PARENT_PAGE_ID },
      icon: { emoji: '👤' },
      properties: { title: { title: [{ text: { content: contact.name } }] } },
      children: [
        { object: 'block', type: 'heading_2', heading_2: { rich_text: [{ text: { content: 'Basic Info' } }] } },
        { object: 'block', type: 'bulleted_list_item', bulleted_list_item: { rich_text: [{ text: { content: 'Current Title: ' + contact.title } }] } },
        { object: 'block', type: 'bulleted_list_item', bulleted_list_item: { rich_text: [{ text: { content: 'LinkedIn: ' } }, { text: { content: contact.linkedin, link: { url: contact.linkedin } } }] } },
        { object: 'block', type: 'heading_2', heading_2: { rich_text: [{ text: { content: 'Relationship to ORCA' } }] } },
        { object: 'block', type: 'bulleted_list_item', bulleted_list_item: { rich_text: [{ text: { content: 'Company: ' + contact.companyRel } }] } },
        { object: 'block', type: 'bulleted_list_item', bulleted_list_item: { rich_text: [{ text: { content: 'Role: ' + contact.roleRel } }] } },
        { object: 'block', type: 'heading_2', heading_2: { rich_text: [{ text: { content: 'Context' } }] } },
        { object: 'block', type: 'paragraph', paragraph: { rich_text: [{ text: { content: contact.context } }] } },
        { object: 'block', type: 'paragraph', paragraph: { rich_text: [{ text: { content: 'Logged: 2026-03-02' } }] } }
      ]
    })
  });
  return res.json();
}

(async () => {
  for (const contact of contacts) {
    const result = await createContact(contact);
    console.log(contact.name + ': ' + (result.id ? '✅ Created' : '❌ Failed'));
    if (!result.id) console.log('Error:', JSON.stringify(result));
    await new Promise(r => setTimeout(r, 300));
  }
  console.log('Done!');
})();
