import test from 'node:test';
import assert from 'node:assert/strict';
import { doesStudentMatchEligibility } from '../../shared/kiosk-sync-contract.mjs';

test('doesStudentMatchEligibility accepts All Departments and wildcard major/year labels', () => {
    const coeStudent = {
        department: 'COE',
        major_program: 'BS Computer Engineering',
        year_level: '4th Year',
    };
    const sebaStudent = {
        department: 'SEBA',
        major_program: 'BS Real Estate Management',
        year_level: '3rd Year',
    };

    const allDeptNullRule = [{ department: 'All Departments', major_program: null, year_level: null }];
    assert.equal(doesStudentMatchEligibility(coeStudent, allDeptNullRule), true);
    assert.equal(doesStudentMatchEligibility(sebaStudent, allDeptNullRule), true);

    const allDeptStringRule = [{
        department: 'All Departments',
        major_program: 'All Major/Programs',
        year_level: 'All Year Levels',
    }];
    assert.equal(doesStudentMatchEligibility(coeStudent, allDeptStringRule), true);
    assert.equal(doesStudentMatchEligibility(sebaStudent, allDeptStringRule), true);

    const viewFormattedAllMajors = [{
        department: 'COE',
        major_program: 'All Major / Programs',
        year_level: 'All Year Levels',
    }];
    assert.equal(doesStudentMatchEligibility(coeStudent, viewFormattedAllMajors), true);
    assert.equal(doesStudentMatchEligibility(sebaStudent, viewFormattedAllMajors), false);
});

test('doesStudentMatchEligibility enforces department/year filters alongside All Majors and aliases', () => {
    const bsbaMarketingLong = {
        department: 'SEBA',
        major_program: 'BS Business Administration – Marketing Management',
        year_level: '3rd Year',
    };
    const bsbaEconomicsSpacedDash = {
        department: 'SEBA',
        major_program: 'BS Business Administration - Business Economics',
        year_level: '4th Year',
    };
    const bsedMathLong = {
        department: 'CTE',
        major_program: 'Bachelor of Secondary Education – Mathematics',
        year_level: '2nd Year',
    };

    assert.equal(doesStudentMatchEligibility(bsbaMarketingLong, [
        { department: 'SEBA', major_program: 'All Major/Programs', year_level: '3rd Year' },
    ]), true);
    assert.equal(doesStudentMatchEligibility(bsbaEconomicsSpacedDash, [
        { department: 'SEBA', major_program: 'All Major/Programs', year_level: '3rd Year' },
    ]), false);
    assert.equal(doesStudentMatchEligibility(bsbaMarketingLong, [
        { department: 'SEBA', major_program: 'BS Business Administration-Marketing', year_level: null },
    ]), true);
    assert.equal(doesStudentMatchEligibility(bsbaEconomicsSpacedDash, [
        { department: 'SEBA', major_program: 'BS Business Administration-Business Economics', year_level: null },
    ]), true);
    assert.equal(doesStudentMatchEligibility(bsedMathLong, [
        { department: 'CTE', major_program: 'BSEd Mathematics', year_level: '2nd Year' },
    ]), true);
    assert.equal(doesStudentMatchEligibility(bsedMathLong, [
        { department: 'CTE', major_program: 'BSEd English', year_level: '2nd Year' },
    ]), false);
    assert.equal(doesStudentMatchEligibility(null, []), false);
    assert.equal(doesStudentMatchEligibility(bsbaMarketingLong, []), true);
});
