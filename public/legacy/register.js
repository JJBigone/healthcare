window.whenLegacyReady(function() {
    const ageInput = document.getElementById('age');
    if (ageInput) {
        ageInput.addEventListener('input', function(e) {
            const val = parseInt(e.target.value, 10);
            if (!isNaN(val) && val > 120) {
                e.target.value = 120;
            }
        });
    }
    const sizeButtons = document.querySelectorAll('.size-btn');
    const savedSize = localStorage.getItem('fontSize') || 'large';
    
    document.body.classList.add('font-' + savedSize);
    
    sizeButtons.forEach(btn => {
        if (btn.dataset.size === savedSize) {
            btn.classList.add('active');
        }
        
        btn.addEventListener('click', function() {
            const size = this.dataset.size;
            
            sizeButtons.forEach(b => b.classList.remove('active'));
            
            this.classList.add('active');
            
            document.body.classList.remove('font-normal', 'font-large');
            
            document.body.classList.add('font-' + size);
            
            localStorage.setItem('fontSize', size);
        });
    });
});

function goToQuestions() {
    const nickname = document.getElementById('nickname').value;
    const genderInput = document.querySelector('input[name="gender"]:checked');
    const age = document.getElementById('age').value;
    const weight = document.getElementById('weight').value;
    const height = document.getElementById('height').value;

    if (!nickname || !genderInput || !age || !weight || !height) {
        Swal.fire({ icon: 'warning', title: 'กรุณากรอกข้อมูล', text: 'กรุณากรอกข้อมูลให้ครบถ้วน' });
        return;
    }

    const ageNum = parseInt(age, 10);
    if (isNaN(ageNum) || ageNum < 1 || ageNum > 120) {
        Swal.fire({ icon: 'error', title: 'อายุไม่ถูกต้อง', text: 'กรุณากรอกอายุระหว่าง 1 ถึง 120 ปี' });
        return;
    }

    const gender = genderInput.value;

    localStorage.setItem('registerData', JSON.stringify({
        nickname,
        gender,
        age: ageNum,
        weight: parseFloat(weight),
        height: parseInt(height)
    }));

    window.location.href = 'notice.html';
}
