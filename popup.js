
document.addEventListener('DOMContentLoaded', () => {
  const fields = [
      'salutation', 'gender', 'name_en', 'name_hi',
      'father_name_en', 'father_name_hi', 'mother_name_en', 'mother_name_hi',
      'husband_name_en', 'husband_name_hi', 'mobile', 'email',
      'state', 'district', 'sub_division', 'block',
      'local_body_type', 'ward_no', 'village', 'post_office', 'police_station', 'pin_code',
      'profession', 'purpose',
      'income_govt', 'income_agri', 'income_business', 'income_other',
      'category', 'caste', 'residence_type'
  ];

  let currentProfile = 'profile1';

  // Section toggle logic
  const radios = document.querySelectorAll('input[name="cert_type"]');
  radios.forEach(radio => {
      radio.addEventListener('change', (e) => {
          document.getElementById('income_section').style.display = 'none';
          document.getElementById('caste_section').style.display = 'none';
          document.getElementById('residence_section').style.display = 'none';
          document.getElementById(e.target.value + '_section').style.display = 'block';
          chrome.storage.local.set({ currentCertType: e.target.value });
      });
  });

  const loadData = (profileKey) => {
      chrome.storage.local.get(['userData'], (result) => {
          const allData = result.userData || {};
          const data = allData[profileKey] || {};
          fields.forEach(field => {
              const el = document.getElementById(field);
              if (el) el.value = data[field] || '';
          });
      });
  };

  // Initial load
  chrome.storage.local.get(['currentProfile', 'currentCertType'], (result) => {
      if (result.currentProfile) {
          currentProfile = result.currentProfile;
          document.getElementById('profile_selector').value = currentProfile;
      }
      if (result.currentCertType) {
          const radio = document.querySelector('input[name="cert_type"][value="' + result.currentCertType + '"]');
          if (radio) {
              radio.checked = true;
              radio.dispatchEvent(new Event('change'));
          }
      }
      loadData(currentProfile);
  });

  document.getElementById('profile_selector').addEventListener('change', (e) => {
      currentProfile = e.target.value;
      chrome.storage.local.set({ currentProfile: currentProfile });
      loadData(currentProfile);
  });

  document.getElementById('saveBtn').addEventListener('click', () => {
      const data = {};
      fields.forEach(field => {
          const el = document.getElementById(field);
          if (el) data[field] = el.value;
      });

      chrome.storage.local.get(['userData'], (result) => {
          const allData = result.userData || {};
          allData[currentProfile] = data;
          chrome.storage.local.set({ userData: allData }, () => {
              const btn = document.getElementById('saveBtn');
              btn.textContent = '✅ Saved Successfully!';
              btn.style.background = '#059669';
              setTimeout(() => {
                  btn.textContent = '💾 Save Details';
                  btn.style.background = '#2563eb';
              }, 2000);
          });
      });
  });

  document.getElementById('fillBtn').addEventListener('click', () => {
      chrome.storage.local.get(['userData', 'currentProfile'], (result) => {
          const allData = result.userData || {};
          const prof = result.currentProfile || 'profile1';
          const data = allData[prof];
          if (!data) {
              alert("Please save your details first for this profile.");
              return;
          }
          
          chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
              if (tabs[0]) {
                  chrome.tabs.sendMessage(tabs[0].id, { action: 'FILL_RTPS_FORM', data: data }, (response) => {
                      if (chrome.runtime.lastError) {
                          alert("Failed to connect to page. Please refresh the RTPS website and try again.");
                      } else {
                          const btn = document.getElementById('fillBtn');
                          btn.textContent = '✅ Form Filled!';
                          btn.style.background = '#10b981';
                          setTimeout(() => {
                              btn.textContent = '⚡ Auto-Fill Form Now';
                              btn.style.background = '#2563eb';
                          }, 2000);
                      }
                  });
              }
          });
      });
  });
});
