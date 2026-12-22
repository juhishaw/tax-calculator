import { TestBed } from '@angular/core/testing';

import { TaxpayerDetails } from '../models/tax.model';
import { TaxService } from './tax.service';

describe('TaxService', () => {
  let service: TaxService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TaxService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('new regime slabs (FY 2025–26, before cess)', () => {
    const cases: [income: number, slabTax: number][] = [
      [0, 0],
      [400000, 0],
      [800000, 0],
      [1200000, 0], // rebate
      [1300000, 75000],
      [1600000, 120000],
      [2000000, 200000],
      [2400000, 300000],
      [3000000, 480000],
    ];

    cases.forEach(([income, expected]) => {
      it(`charges ₹${expected} on ₹${income}`, () => {
        expect(service.getTaxWithMarginalRelief(income)).toBe(expected);
      });
    });

    it('caps tax at the income above ₹12L (marginal relief)', () => {
      expect(service.getTaxWithMarginalRelief(1210000)).toBe(10000);
      expect(service.getTaxWithMarginalRelief(1270000)).toBe(70000);
      expect(service.getTaxWithMarginalRelief(1275000)).toBe(71250);
    });
  });

  describe('regime totals for a gross salary (including cess)', () => {
    const taxpayer = (overrides: Partial<TaxpayerDetails>) =>
      ({
        salary: 0,
        basicPercentage: 0,
        hra: 0,
        rentPaid: 0,
        ppf: 0,
        lic: 0,
        pf: 0,
        healthInsuranceSelf: 0,
        healthInsuranceParents: 0,
        nps: 0,
        ...overrides,
      }) as TaxpayerDetails;

    const newCases: [salary: number, tax: number][] = [
      [50000, 0],
      [1275000, 0], // ₹12L after the standard deduction
      [1285000, 10400], // marginal relief of ₹10,000, plus cess
      [1675000, 124800],
      [2475000, 312000],
    ];

    newCases.forEach(([salary, expected]) => {
      it(`new regime: ₹${expected} on a ₹${salary} salary`, () => {
        const tax = service.calculateNewRegimeTax(taxpayer({ salary }));
        expect(Math.round(tax)).toBe(expected);
      });
    });

    const oldCases: [salary: number, tax: number][] = [
      [40000, 0],
      [550000, 0], // ₹5L after the standard deduction: full rebate
      [560000, 15080], // rebate no longer applies
      [1050000, 117000],
      [1650000, 304200],
    ];

    oldCases.forEach(([salary, expected]) => {
      it(`old regime: ₹${expected} on a ₹${salary} salary`, () => {
        const tax = service.calculateOldRegimeTax(taxpayer({ salary }));
        expect(Math.round(tax)).toBe(expected);
      });
    });

    it('old regime: applies the rebate after other deductions', () => {
      const data = taxpayer({ salary: 700000, ppf: 150000 });
      expect(service.calculateOldRegimeTax(data)).toBe(0);
    });
  });
});
