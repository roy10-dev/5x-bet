import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getAvatarInitial,
  isValidUpiId,
  isValidUpiPhone,
  normalizeUpiPhone,
  sanitizeImageUrl,
  validateManualDepositInput,
  validateManualWithdrawInput,
} from './upi';

describe('Avatar initials', () => {
  it('picks uppercase first letter from name, then email, then U', () => {
    assert.equal(getAvatarInitial('surya', 'a@b.com'), 'S');
    assert.equal(getAvatarInitial('  rahul', 'a@b.com'), 'R');
    assert.equal(getAvatarInitial('', 'alex@gmail.com'), 'A');
    assert.equal(getAvatarInitial('   ', '   '), 'U');
    assert.equal(getAvatarInitial(undefined, undefined), 'U');
  });
});

describe('Manual UPI helpers', () => {
  it('validates UPI phone numbers including +91 prefix', () => {
    assert.equal(normalizeUpiPhone('+91 98765 43210'), '9876543210');
    assert.equal(isValidUpiPhone('9876543210'), true);
    assert.equal(isValidUpiPhone('1234567890'), false);
    assert.equal(isValidUpiPhone('98765'), false);
  });

  it('validates UPI ID format', () => {
    assert.equal(isValidUpiId('player@okhdfcbank'), true);
    assert.equal(isValidUpiId('name.123@ybl'), true);
    assert.equal(isValidUpiId('not-a-upi'), false);
    assert.equal(isValidUpiId('bad@'), false);
  });

  it('sanitizes QR image URLs against unsafe schemes', () => {
    const defaultQr = '/assets/aistudio/57554f1b-9def-4faa-b9a1-a6a661ad5c1e_17b903a1.jpeg';
    assert.equal(sanitizeImageUrl(''), defaultQr);
    assert.equal(sanitizeImageUrl('/custom-qr.png'), '/custom-qr.png');
    assert.equal(sanitizeImageUrl('https://cdn.example.com/qr.png'), 'https://cdn.example.com/qr.png');
    assert.equal(sanitizeImageUrl('javascript:alert(1)'), defaultQr);
    assert.equal(sanitizeImageUrl('data:text/html,<script>alert(1)</script>'), defaultQr);
  });

  it('validates manual deposit bounds', () => {
    assert.equal(validateManualDepositInput('').valid, false);
    assert.equal(validateManualDepositInput('50').valid, false);
    assert.equal(validateManualDepositInput('5000000000').valid, false);
    assert.equal(validateManualDepositInput('500').valid, true);
    assert.equal(validateManualDepositInput('100000').valid, true);
  });

  it('validates manual withdrawal amount, balance, phone, and UPI ID', () => {
    assert.equal(
      validateManualWithdrawInput({
        rawAmount: '200',
        upiPhone: '9876543210',
        upiId: 'player@okaxis',
        walletBalance: 500,
      }).valid,
      true
    );
    assert.equal(
      validateManualWithdrawInput({
        rawAmount: '800',
        upiPhone: '9876543210',
        upiId: 'player@okaxis',
        walletBalance: 500,
      }).valid,
      false
    );
    assert.equal(
      validateManualWithdrawInput({
        rawAmount: '200',
        upiPhone: '12345',
        upiId: 'player@okaxis',
        walletBalance: 500,
      }).valid,
      false
    );
    assert.equal(
      validateManualWithdrawInput({
        rawAmount: '200',
        upiPhone: '9876543210',
        upiId: 'invalid',
        walletBalance: 500,
      }).valid,
      false
    );
  });
});
