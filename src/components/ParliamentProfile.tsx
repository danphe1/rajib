import { formatDay, useSite } from '../lib/content';

const percent = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
export function ParliamentProfile() {
  const { content, language, t, pick, num } = useSite();
  const { profile, parliament, contact } = content.settings;
  const details = [
    [t('सदन र कार्यकाल', 'House and term'), profile.houseTerm], [t('निर्वाचन क्षेत्र / दल', 'Constituency / party'), profile.constituencyParty],
    [t('शिक्षा', 'Education'), profile.education], [t('अघिल्लो अनुभव', 'Previous experience'), profile.experience],
    [t('प्रकाशन', 'Publication'), profile.publication], [t('राजनीतिक सदस्यता', 'Party membership'), profile.membership],
  ] as const;
  const house = num(percent(parliament.houseAttended, parliament.houseTotal));
  const committee = num(percent(parliament.committeeAttended, parliament.committeeTotal));
  const metrics = [
    [num(`${parliament.houseAttended}/${parliament.houseTotal}`), t(`सदन उपस्थिति · ${house}%`, `House attendance · ${house}%`)],
    [num(`${parliament.committeeAttended}/${parliament.committeeTotal}`), t(`समिति उपस्थिति · ${committee}%`, `Committee attendance · ${committee}%`)],
    [num(parliament.speeches), t('सदन वक्तव्य', 'House speeches')],
    [num(parliament.responsibilities[language].length), t('समिति जिम्मेवारी', 'Committee responsibilities')],
  ];
  return <section className="official-profile"><div className="official-profile-heading"><div><p>{t('संघीय संसद्को अभिलेख', 'Federal Parliament record')}</p><h2>{t('आधिकारिक संसदीय विवरण', 'Official parliamentary profile')}</h2></div><a href={parliament.sourceUrl} target="_blank" rel="noreferrer">{t('मूल प्रोफाइल हेर्नुहोस्', 'View source profile')} ↗</a></div>
    <dl>{details.filter(([, v]) => pick(v)).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{pick(value)}</dd></div>)}</dl>
    <div className="official-profile-metrics">{metrics.map(([value, label]) => <div key={label}><strong>{value}</strong><span>{label}</span></div>)}</div>
    <h3>{t('समिति जिम्मेवारी', 'Committee responsibilities')}</h3><ul>{parliament.responsibilities[language].map((r) => <li key={r}>{r}</li>)}</ul>
    <p>{pick(contact.staff)} · <a href={`tel:${contact.phone.replace(/[^+0-9]/g, '')}`}>{contact.phone}</a></p>
    <small>{t(`पछिल्लो जाँच: ${formatDay(parliament.verifiedOn, 'ne')}। यो जाँच मितिको विवरण हो; स्वतः अद्यावधिक हुँदैन।`, `Last verified ${formatDay(parliament.verifiedOn, 'en')}. This is a snapshot from that day and does not update automatically.`)}</small></section>;
}
