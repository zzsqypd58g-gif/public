document.addEventListener('DOMContentLoaded', () => {
    const patientForm = document.getElementById('patientForm');
    const patientListBody = document.querySelector('#patientList tbody');
    const noBooksMessage = document.getElementById('noBooksMessage');
    const searchInput = document.getElementById('searchInput');

    let allPatients = [];

    // Fungsi mengambil data dari API
    async function fetchPatients() {
        const response = await fetch('/api/pendaftaran');
        allPatients = await response.json();
        displayPatients(allPatients);
        updateStats();
    }

    function updateStats() {
        document.getElementById('totalAntrean').textContent = allPatients.length;
        document.getElementById('totalProses').textContent = allPatients.filter(p => p.status === 'Diperiksa').length;
    }

    function displayPatients(patientsToDisplay) {
        patientListBody.innerHTML = ''; 
        if (patientsToDisplay.length === 0) {
            noBooksMessage.style.display = 'block';
            patientListBody.style.display = 'none';
        } else {
            noBooksMessage.style.display = 'none';
            patientListBody.style.display = 'table-row-group';
            patientsToDisplay.forEach(item => {
                const row = patientListBody.insertRow();
                row.insertCell().innerHTML = `<span class="antrean-number">${item.no_antrean}</span>`;
                row.insertCell().innerHTML = `<strong>${item.nama_pasien}</strong><br><small>${item.nik}</small>`;
                row.insertCell().textContent = item.dokter;
                row.insertCell().textContent = item.poli;
                
                const statusCell = row.insertCell();
                const statusClass = item.status === 'Menunggu' ? 'waiting' : (item.status === 'Diperiksa' ? 'process' : 'done');
                statusCell.innerHTML = `<span class="badge ${statusClass}" onclick="changeStatus(${item.id}, '${item.status}')" style="cursor:pointer">${item.status}</span>`;
                
                row.insertCell().textContent = new Date(item.waktu_daftar).toLocaleTimeString('id-ID', {hour: '2-digit', minute:'2-digit'});

                const actionCell = row.insertCell();
                const deleteBtn = document.createElement('button');
                deleteBtn.innerHTML = '<i class="fas fa-trash"></i>';
                deleteBtn.className = 'btn-delete';
                deleteBtn.onclick = () => deletePatient(item.id);
                actionCell.appendChild(deleteBtn);
            });
        }
    }

    window.changeStatus = async (id, currentStatus) => {
        const nextStatus = currentStatus === 'Menunggu' ? 'Diperiksa' : (currentStatus === 'Diperiksa' ? 'Selesai' : 'Menunggu');
        await fetch(`/api/pendaftaran/${id}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: nextStatus })
        });
        fetchPatients();
    };

    async function deletePatient(id) {
        if (confirm('Hapus data pendaftaran ini?')) {
            await fetch(`/api/pendaftaran/${id}`, { method: 'DELETE' });
            fetchPatients();
        }
    }

    patientForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const data = {
            nama_pasien: document.getElementById('nama_pasien').value,
            nik: document.getElementById('nik').value,
            keluhan: document.getElementById('keluhan').value,
            dokter: document.getElementById('dokter').value,
            poli: document.getElementById('poli').value,
            no_hp: document.getElementById('no_hp').value
        };

        await fetch('/api/pendaftaran', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        patientForm.reset();
        fetchPatients();
    });

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase();
            const filtered = allPatients.filter(item => 
            item.nama_pasien.toLowerCase().includes(searchTerm) || 
            item.nik.toLowerCase().includes(searchTerm)
        );
        displayPatients(filtered);
    });
    }

    fetchPatients();
});
