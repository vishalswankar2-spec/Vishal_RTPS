
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'FILL_RTPS_FORM') {
        executeAutoFill(request.data);
        sendResponse({ success: true });
    }
    return true;
});

function executeAutoFill(info) {
    if (!info) return;
    console.log("RTPS AutoFill: Starting injection with data:", info);

    const setNativeValue = (el, value) => {
        if (!el || !value) return;
        const previousValue = el.value;
        el.value = value;
        const tracker = el._valueTracker;
        if (tracker) tracker.setValue(previousValue);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        el.dispatchEvent(new Event('blur', { bubbles: true }));
        
        // Trigger jQuery change if available (ServicePlus heavily uses jQuery)
        if (typeof window.$ !== 'undefined') {
            try { window.$(el).val(value).trigger('change'); } catch(e) {}
        }
    };

    const strictSet = (selector, val) => {
        if (!val) return;
        const els = document.querySelectorAll(selector);
        els.forEach(el => setNativeValue(el, val));
    };

    const getContext = (el) => {
        let ctx = (el.name || '') + " " + (el.id || '') + " " + (el.placeholder || '') + " " + (el.title || '');
        ctx = ctx.toLowerCase();
        
        let prev = el.previousElementSibling;
        if (prev) ctx += " " + prev.innerText.toLowerCase();
        
        let parent = el.parentElement;
        if (parent) {
            let prevParent = parent.previousElementSibling;
            if (prevParent) ctx += " " + prevParent.innerText.toLowerCase();
        }
        
        if (el.id) {
            let lbl = document.querySelector('label[for="' + el.id + '"]');
            if (lbl) ctx += " " + lbl.innerText.toLowerCase();
        }
        
        let labels = document.querySelectorAll('label');
        labels.forEach(l => {
            if (l.htmlFor === el.id || l.contains(el)) {
                ctx += " " + l.innerText.toLowerCase();
            }
        });
        
        return ctx;
    };

    const fillInput = (val, matchers, excluders = []) => {
        if (!val) return;
        const inputs = document.querySelectorAll('input[type="text"], input[type="email"], input[type="number"], input:not([type]), textarea');
        for (let el of inputs) {
            if (el.disabled || el.readOnly || el.type === 'hidden') continue;
            let ctx = getContext(el);
            let isMatch = matchers.some(m => ctx.includes(m.toLowerCase()));
            let isExcluded = excluders.some(e => ctx.includes(e.toLowerCase()));
            if (isMatch && !isExcluded) {
                setNativeValue(el, val);
            }
        }
    };

    const fillSelect = (val, matchers, excluders = []) => {
        if (!val) return;
        const selects = document.querySelectorAll('select');
        for (let el of selects) {
            if (el.disabled || el.readOnly) continue;
            let ctx = getContext(el);
            let isMatch = matchers.some(m => ctx.includes(m.toLowerCase()));
            let isExcluded = excluders.some(e => ctx.includes(e.toLowerCase()));
            if (isMatch && !isExcluded) {
                let opts = Array.from(el.options);
                for (let opt of opts) {
                    if (opt.text.toLowerCase().includes(val.toLowerCase()) || opt.value.toLowerCase().includes(val.toLowerCase())) {
                        setNativeValue(el, opt.value);
                        break;
                    }
                }
            }
        }
    };

    // 1. Strict Matchers
    strictSet('input[name="applicantName" i], input[id="applicantName" i]', info.name_en);
    strictSet('input[name="applicantNameHi" i], input[id="applicantNameHi" i]', info.name_hi);
    strictSet('input[name="fatherName" i], input[id="fatherName" i]', info.father_name_en);
    strictSet('input[name="fatherNameHi" i], input[id="fatherNameHi" i]', info.father_name_hi);
    strictSet('input[name="motherName" i], input[id="motherName" i]', info.mother_name_en);
    strictSet('input[name="motherNameHi" i], input[id="motherNameHi" i]', info.mother_name_hi);
    strictSet('input[name="husbandName" i], input[id="husbandName" i]', info.husband_name_en);
    strictSet('input[name="husbandNameHi" i], input[id="husbandNameHi" i]', info.husband_name_hi);
    
    strictSet('input[name="mobileNo" i], input[id="mobileNo" i]', info.mobile);
    strictSet('input[name="emailId" i], input[id="emailId" i]', info.email);
    
    strictSet('select[name="state" i], select[id="state" i]', info.state);
    strictSet('select[name="district" i], select[id="district" i]', info.district);
    strictSet('select[name="subDivision" i], select[id="subDivision" i]', info.sub_division);
    strictSet('select[name="block" i], select[id="block" i]', info.block);
    strictSet('input[name="wardNo" i], input[id="wardNo" i]', info.ward_no);
    strictSet('input[name="village" i], input[id="village" i]', info.village);
    strictSet('input[name="postOffice" i], input[id="postOffice" i]', info.post_office);
    strictSet('select[name="policeStation" i], select[id="policeStation" i]', info.police_station);
    strictSet('input[name="pinCode" i], input[id="pinCode" i]', info.pin_code);
    
    strictSet('select[name="category" i], select[id="category" i]', info.category);
    strictSet('select[name="caste" i], select[id="caste" i]', info.caste);
    strictSet('select[name="profession" i], select[name="occupation" i], select[id="profession" i]', info.profession);
    strictSet('input[name="purpose" i], input[id="purpose" i]', info.purpose);
    
    strictSet('input[name="incomeGovt" i], input[id="incomeGovt" i]', info.income_govt);
    strictSet('input[name="incomeOther" i], input[id="incomeOther" i], input[name="incomeSalary" i]', info.income_other);
    strictSet('input[name="incomeBusiness" i], input[id="incomeBusiness" i]', info.income_business);
    strictSet('input[name="incomeAgri" i], input[id="incomeAgri" i]', info.income_agri);

    // 2. Fallback Contextual Matchers
    fillSelect(info.salutation, ['salutation', 'अभिवादन'], []);
    
    fillInput(info.name_en, ['name of applicant', 'applicantname', 'applicant_name'], ['hindi', 'hi', 'हिंदी', 'husband', 'father', 'mother']);
    fillInput(info.name_hi, ['applicantnamehi', 'applicant_name_hi', 'hindi', 'hi', 'आवेदक', 'आवेदिका'], ['husband', 'father', 'mother', 'पिता', 'माता', 'पति']);
    
    fillInput(info.father_name_en, ['name of father', 'fathername', 'father_name'], ['hindi', 'hi', 'हिंदी', 'husband', 'mother', 'माता', 'पति']);
    fillInput(info.father_name_hi, ['fathernamehi', 'father_name_hi', 'पिता'], ['english', 'en', 'husband', 'mother', 'माता', 'पति']);
    
    fillInput(info.mother_name_en, ['name of mother', 'mothername', 'mother_name'], ['hindi', 'hi', 'हिंदी', 'father', 'husband', 'पिता', 'पति']);
    fillInput(info.mother_name_hi, ['mothernamehi', 'mother_name_hi', 'माता'], ['english', 'en', 'father', 'husband', 'पिता', 'पति']);
    
    fillInput(info.husband_name_en, ['name of husband', 'husbandname', 'husband_name'], ['hindi', 'hi', 'हिंदी', 'father', 'mother', 'पिता', 'माता']);
    fillInput(info.husband_name_hi, ['husbandnamehi', 'husband_name_hi', 'पति'], ['english', 'en', 'father', 'mother', 'पिता', 'माता']);
    
    fillInput(info.mobile, ['mobile', 'मोबाइल'], []);
    fillInput(info.email, ['email', 'ईमेल'], []);

    fillSelect(info.state, ['state', 'राज्य'], []);
    fillSelect(info.district, ['district', 'जिला'], []);
    fillSelect(info.sub_division, ['sub division', 'sub-division', 'अनुमंडल'], []);
    fillSelect(info.block, ['block', 'प्रखंड'], []);
    fillInput(info.ward_no, ['ward no', 'वार्ड'], []);
    fillInput(info.village, ['village', 'town', 'ग्राम', 'मोहल्ला'], []);
    fillInput(info.post_office, ['post office', 'डाकघर'], []);
    fillSelect(info.police_station, ['police station', 'थाना'], []);
    fillInput(info.pin_code, ['pin code', 'pincode', 'पिन कोड'], []);

    fillSelect(info.category, ['category', 'वर्ग'], []);
    fillSelect(info.caste, ['caste', 'जाति'], []);
    fillSelect(info.profession, ['profession', 'occupation', 'पेशा'], []);
    fillInput(info.purpose, ['purpose', 'उद्देश्य'], []);
    
    fillInput(info.income_govt, ['government service', 'सरकारी सेवा', 'govtservice', 'income_govt', 'incomegovt'], []);
    fillInput(info.income_other, ['salary', 'वेतन', 'other sources', 'अन्य स्रोतों', 'income_other', 'incomeother'], []);
    fillInput(info.income_business, ['business', 'व्यापार', 'व्यवसाय', 'incomebusiness', 'income_business'], []);
    fillInput(info.income_agri, ['agriculture', 'कृषि', 'incomeagri', 'income_agri'], []);

    // 3. Radio Handlers
    const checkRadio = (infoValue, keywordsList, customMatchFn = null) => {
        if (!infoValue) return;
        const radios = document.querySelectorAll('input[type="radio"]');
        radios.forEach(radio => {
             let matchText = (radio.value || '').toLowerCase();
             const label = document.querySelector('label[for="' + radio.id + '"]');
             if (label) matchText += ' ' + label.textContent.toLowerCase();
             if (radio.parentElement) matchText += ' ' + radio.parentElement.textContent.toLowerCase();
             
             const parentTd = radio.closest('td, div, .form-group, .col-md-12');
             if (parentTd) matchText += ' ' + parentTd.textContent.toLowerCase();

             let isContextMatch = keywordsList.some(k => matchText.includes(k));
             if (isContextMatch) {
                 let isMatch = false;
                 
                 if (customMatchFn) {
                     isMatch = customMatchFn(infoValue, matchText, radio);
                 }

                 if (isMatch) {
                     radio.checked = true;
                     radio.dispatchEvent(new Event('change', { bubbles: true }));
                     radio.dispatchEvent(new Event('click', { bubbles: true }));
                     
                     if (typeof window.$ !== 'undefined') {
                         try { window.$(radio).trigger('click').trigger('change'); } catch(e) {}
                     }
                 }
             }
        });
    };

    checkRadio(info.gender, ['gender', 'लिंग', 'male', 'female', 'पुरुष', 'स्त्री', 'third gender', 'तृतीय लिंग'], (val, text, rad) => {
        if (val === 'M' && (text.includes('male') || text.includes('पुरुष') || rad.value==='1' || rad.value==='M')) {
            if (!text.includes('female')) return true; 
        }
        if (val === 'F' && (text.includes('female') || text.includes('स्त्री') || rad.value==='2' || rad.value==='F')) return true;
        if (val === 'T' && (text.includes('third') || text.includes('तृतीय') || rad.value==='3' || rad.value==='T')) return true;
        return false;
    });

    checkRadio(info.local_body_type, ['local body', 'स्थानीय निकाय', 'panchayat', 'पंचायत', 'नगर'], (val, text, rad) => {
        if (val === 'Gram Panchayat' && (text.includes('gram panchayat') || text.includes('ग्राम पंचायत') || rad.value==='1')) return true;
        if (val === 'Municipal Corporation' && (text.includes('municipal corporation') || text.includes('नगर निगम') || rad.value==='2')) return true;
        if (val === 'Municipality' && (text.includes('municipality') || text.includes('नगर परिषद्') || text.includes('नगर परिषद') || rad.value==='3')) return true;
        if (val === 'Town Panchayat' && (text.includes('town panchayat') || text.includes('नगर पंचायत') || rad.value==='4')) return true;
        return false;
    });

    checkRadio(info.residence_type, ['type of residence', 'निवास का प्रकार', 'स्थायी', 'अस्थायी'], (val, text, rad) => {
        if (val === 'Permanent' && (text.includes('permanent') || text.includes('स्थायी') || rad.value==='1')) return true;
        if (val === 'Temporary' && (text.includes('temporary') || text.includes('अस्थायी') || rad.value==='2')) return true;
        return false;
    });

    // Success Notification
    let toast = document.getElementById('rtps-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'rtps-toast';
        toast.style.cssText = "position:fixed; top:20px; right:20px; background:#10b981; color:white; padding:12px 20px; border-radius:8px; z-index:999999; font-family:system-ui, sans-serif; font-weight:bold; box-shadow:0 4px 6px rgba(0,0,0,0.1);";
        document.body.appendChild(toast);
    }
    toast.textContent = "✅ RTPS Form Auto-Filled!";
    toast.style.display = 'block';
    setTimeout(() => { toast.style.display = 'none'; }, 4000);
}
