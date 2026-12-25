const assert = require("node:assert");
const fs     = require("node:fs");
const path   = require("node:path");
const { describe, it } = require("node:test");
const otpTool = require("./index");
const pkg     = require("./package.json");

const { createNewOTP, verifyOTP } = otpTool;

const phone = "8801711223344";
const key   = "verysecret";
const otp   = 1234;
const START = 1700000000000;

describe("createNewOTP", () => {
    it("returns hash.expires.salt", () => {
        assert.match(createNewOTP(phone,otp,key), /^[0-9a-f]{64}\.\d+\.[0-9a-f]{32}$/);
    });

    it("uses a new salt every time", () => {
        assert.notStrictEqual(createNewOTP(phone,otp,key).split(".")[2], createNewOTP(phone,otp,key).split(".")[2]);
    });

    it("expires after 5 minutes by default, or after the given minutes", t => {
        t.mock.timers.enable({ apis: ["Date"], now: START });
        assert.strictEqual(Number(createNewOTP(phone,otp,key).split(".")[1]), START + 5 * 60 * 1000);
        assert.strictEqual(Number(createNewOTP(phone,otp,key,10).split(".")[1]), START + 10 * 60 * 1000);
    });

    it("throws on an unknown algorithm", () => {
        assert.throws(() => createNewOTP(phone,otp,key,5,"not-an-algorithm"));
    });
});

describe("verifyOTP", () => {
    const hash = createNewOTP(phone,otp,key);

    it("accepts the correct otp, as a number or a string", () => {
        assert.strictEqual(verifyOTP(phone,otp,hash,key), true);
        assert.strictEqual(verifyOTP(phone,String(otp),hash,key), true);
    });

    it("accepts an email address", () => {
        const email = "user@example.com";
        assert.strictEqual(verifyOTP(email,otp,createNewOTP(email,otp,key),key), true);
    });

    it("works with the default key", () => {
        assert.strictEqual(verifyOTP(phone,otp,createNewOTP(phone,otp)), true);
    });

    it("keeps leading zeros significant", () => {
        const zeroHash = createNewOTP(phone,"012345",key);
        assert.strictEqual(verifyOTP(phone,"012345",zeroHash,key), true);
        assert.strictEqual(verifyOTP(phone,"12345",zeroHash,key), false);
    });

    it("rejects a wrong otp, phone or key", () => {
        assert.strictEqual(verifyOTP(phone,9999,hash,key), false);
        assert.strictEqual(verifyOTP("0000000000",otp,hash,key), false);
        assert.strictEqual(verifyOTP(phone,otp,hash,"wrongkey"), false);
        assert.strictEqual(verifyOTP(phone,otp,hash), false);
    });

    it("does not let characters move between the phone/email and the otp", () => {
        const long = createNewOTP("user@example.com.test","123456",key);
        assert.strictEqual(verifyOTP("user@example.com.test","123456",long,key), true);
        assert.strictEqual(verifyOTP("user@example.com","test.123456",long,key), false);

        const short = createNewOTP("user@example.com","test.123456",key);
        assert.strictEqual(verifyOTP("user@example.com","test.123456",short,key), true);
        assert.strictEqual(verifyOTP("user@example.com.test","123456",short,key), false);
    });

    it("does not let quotes, commas or backslashes blur the fields", () => {
        for(const sep of ['","', '",', ',"', '\\', '\\","', '"', ",", "."]){
            const h = createNewOTP(`a${sep}b`,"c",key);
            assert.strictEqual(verifyOTP(`a${sep}b`,"c",h,key), true, sep);
            assert.strictEqual(verifyOTP("a",`b${sep}c`,h,key), false, sep);
        }
    });

    it("needs the algorithm used to create the hash", () => {
        const sha512 = createNewOTP(phone,otp,key,5,"sha512");
        assert.strictEqual(verifyOTP(phone,otp,sha512,key,"sha512"), true);
        assert.strictEqual(verifyOTP(phone,otp,sha512,key), false);
    });

    it("accepts until the expiry time and rejects after it", t => {
        t.mock.timers.enable({ apis: ["Date"], now: START });
        const timed = createNewOTP(phone,otp,key,1);
        t.mock.timers.setTime(START + 60 * 1000);
        assert.strictEqual(verifyOTP(phone,otp,timed,key), true);
        t.mock.timers.setTime(START + 60 * 1000 + 1);
        assert.strictEqual(verifyOTP(phone,otp,timed,key), false);
    });

    it("rejects a tampered hash, expiry or salt", () => {
        const [h,e,s] = hash.split(".");
        const flipped = (h[0] === "0" ? "1" : "0") + h.slice(1);
        assert.strictEqual(verifyOTP(phone,otp,`${flipped}.${e}.${s}`,key), false);
        assert.strictEqual(verifyOTP(phone,otp,`${h}.${Number(e) + 600000}.${s}`,key), false);
        assert.strictEqual(verifyOTP(phone,otp,`${h}.never.${s}`,key), false);
        assert.strictEqual(verifyOTP(phone,otp,`${h}.${e}.${"0".repeat(32)}`,key), false);
    });

    it("returns false for a missing or malformed hash instead of throwing", () => {
        for(const bad of [undefined, null, 12345, {}, [], "", "abc", "abc.123", "..", `é.${Date.now() + 60000}.salt`]){
            assert.strictEqual(verifyOTP(phone,otp,bad,key), false, `hash: ${String(bad)}`);
        }
    });
});

describe("type declarations", () => {
    it("package.json points to declarations that match the exports", () => {
        const types    = fs.readFileSync(path.join(__dirname,pkg.types), "utf8");
        const declared = [...types.matchAll(/^export function (\w+)/gm)].map(m => m[1]);
        assert.deepStrictEqual(declared.sort(), Object.keys(otpTool).sort());
    });
});
