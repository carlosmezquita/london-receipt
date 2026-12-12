import './benefits.css';

export function BenefitsGuide() {
  return <section className="benefits-guide" aria-labelledby="benefits-heading">
    <h3 id="benefits-heading">Before you accept</h3>
    <p>Compare guaranteed base salaries first. Use these questions to check what changes in year two, when a joining bonus or relocation payment drops out.</p>
    <details>
      <summary>Level, team and pay reviews</summary>
      <p><strong>What would I own in my first six months?</strong> Ask the hiring manager for one example of work at your level and one at the next. Find out who reviews promotions, when the next cycle starts and whether you’ll qualify as a new joiner.</p>
    </details>
    <details>
      <summary>Bonus and signing payment</summary>
      <p><strong>What did someone at this level actually receive last year?</strong> Check how the first payout is prorated, when you have to be employed and when a joining bonus must be repaid.</p>
      <p>For a £90,000 base with a 10% target, compare £90,000 against £99,000. The second figure assumes the full bonus pays out. Payroll timing can change deductions. <a href="https://www.acas.org.uk/bonuses">Acas bonus terms</a> · <a href="https://www.gov.uk/expenses-and-benefits-bonuses/what-to-report-and-pay">HMRC rules</a></p>
    </details>
    <details>
      <summary>On-call and overtime</summary>
      <p><strong>How many nights did the last engineer on rotation get paged?</strong> Ask how often you’re on call, how weekends and incidents are paid, and whether you get recovery time. A one-week-in-four rota means roughly 13 weeks on duty per year.</p>
    </details>
    <details>
      <summary>Office days and travel</summary>
      <p><strong>Which office and how many days are required in writing?</strong> Check the route from home and the door-to-door time. At the £8.90 Zones 1–2 daily cap, eight eligible travel days cost up to £71.20 with the same card or device. A monthly Travelcard costs £171.70. Try both in London examples. <a href="https://content.tfl.gov.uk/adult-fares.pdf">TfL fares</a></p>
    </details>
    <details>
      <summary>Pension and salary sacrifice</summary>
      <p><strong>Does the employer match apply to my whole salary?</strong> At £85,000, a 3% employer contribution is £2,550 on full base or £1,320.90 on qualifying earnings between £6,240 and £50,270. Ask what you have to contribute to get the maximum match.</p>
      <p>Enter only your own salary sacrifice in the calculator. <a href="https://www.gov.uk/workplace-pensions/what-you-your-employer-and-the-government-pay">Pension contributions</a> · <a href="https://www.thepensionsregulator.gov.uk/en/business-advisers/automatic-enrolment-guide-for-business-advisers/automatic-enrolment-earnings-threshold">2026/27 thresholds</a></p>
    </details>
    <details>
      <summary>Shares and options</summary>
      <p><strong>When can I sell, and what happens if I leave?</strong> Ask how many shares vest each year and when the first tranche vests. For startup options, request the exercise price, fully diluted ownership percentage, expiry date and time to exercise after leaving.</p>
      <p>Calculate the cost to exercise by multiplying your vested options by the exercise price. Keep illiquid shares separate from your spending budget. <a href="https://www.gov.uk/tax-employee-share-schemes">UK share schemes</a></p>
    </details>
    <details>
      <summary>Visa sponsorship and relocation</summary>
      <p><strong>Can you sponsor this specific role and which fees will you cover?</strong> Confirm the occupation code, contracted hours and applicable salary rules. Check reimbursement for dependants, the health surcharge and moving costs, plus any repayment conditions.</p>
      <p>Use the visa setting to estimate one-off fees separately from your monthly pay. <a href="https://www.gov.uk/skilled-worker-visa/your-job">Skilled Worker eligibility</a> · <a href="https://www.gov.uk/expenses-and-benefits-relocation/whats-exempt">Relocation costs</a></p>
    </details>
    <details>
      <summary>Holiday, leave and medical cover</summary>
      <p><strong>Are bank holidays and Christmas closure days included?</strong> Most five-day workers get at least 28 days, which can include bank holidays. Ask how many weeks of sick and parental leave are on full pay, when you qualify and how much family health cover costs.</p>
      <p><a href="https://www.gov.uk/holiday-entitlement-rights">Holiday entitlement</a> · <a href="https://www.gov.uk/expenses-and-benefits-medical-treatment/what-to-report-and-pay">Medical benefits</a></p>
    </details>
    <details>
      <summary>Childcare and the £100k threshold</summary>
      <p><strong>Could a bonus put either parent over £100,000 in adjusted net income?</strong> That can affect eligibility for Tax-Free Childcare and funded hours for working parents in England. The receipt excludes household benefits. Check other income and taxable benefits too.</p>
      <p><a href="https://www.gov.uk/tax-free-childcare/check-if-youre-eligible">Tax-Free Childcare</a> · <a href="https://www.gov.uk/free-childcare-if-working/check-youre-eligible">Funded hours</a> · <a href="https://www.gov.uk/child-benefit-tax-charge">Child Benefit charge</a></p>
    </details>
  </section>;
}
