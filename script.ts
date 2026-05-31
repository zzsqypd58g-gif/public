document.addEventListener('DOMContentLoaded', (): void => {
    const patientForm = document.getElementById('patientForm') as HTMLFormElement;
    const patientListBody = document.querySelector('#patientList tbody') as HTMLTableSectionElement;
    const noBooksMessage = document.getElementById('noBooksMessage') as HTMLParagraphElement;
    const searchInput = document.getElementById('searchInput') as HTMLInputElement;

    interface Patient {
        id: number;
        no_antrean: string;
        nama_pasien: string;
        nik: string;
        keluhan: string | null;
        dokter: string;
        poli: string;
        no_hp: string | null;
        status: 'Menunggu' | 'Diperiksa' | 'Selesai';
        waktu_daftar: string;
    }

    let allPatients: Patient[] = [];

    async function fetchPatients(): Promise<void> {
        const response: Response = await fetch('/api/pendaftaran');
        allPatients = (await response.json()) as Patient[];
        displayPatients(allPatients);
        updateStats();
    }

    function updateStats(): void {
        const totalAntreanElement = document.getElementById('totalAntrean');
        const totalProsesElement = document.getElementById('totalProses');
        if (totalAntreanElement && totalProsesElement) {
            totalAntreanElement.textContent = allPatients.length.toString();
            totalProsesElement.textContent = allPatients.filter(p => p.status === 'Diperiksa').length.toString();
        }
    }

    function displayPatients(patientsToDisplay: Patient[]): void {
        patientListBody.innerHTML = ''; 
        if (patientsToDisplay.length === 0) {
            noBooksMessage.style.display = 'block';
            patientListBody.style.display = 'none';
        } else {
            noBooksMessage.style.display = 'none';
            patientListBody.style.display = 'table-row-group';
            patientsToDisplay.forEach((item: Patient) => {
                const row: HTMLTableRowElement = patientListBody.insertRow();
                row.insertCell().innerHTML = `<span class="antrean-number">${item.no_antrean}</span>`; // No. Antrean
                row.insertCell().innerHTML = `<strong>${item.nama_pasien}</strong><br><small>${item.nik}</small>`; // Nama Pasien & NIK
                row.insertCell().textContent = item.dokter; // Dokter
                row.insertCell().textContent = item.poli; // Poli
                
                const statusCell: HTMLTableCellElement = row.insertCell(); // Status
                const statusClass: string = item.status === 'Menunggu' ? 'waiting' : (item.status === 'Diperiksa' ? 'process' : 'done');
                statusCell.innerHTML = `<span class="badge ${statusClass}" onclick="window.changeStatus(${item.id}, '${item.status}')" style="cursor:pointer">${item.status}</span>`;
                
                row.insertCell().textContent = new Date(item.waktu_daftar).toLocaleTimeString('id-ID', {hour: '2-digit', minute:'2-digit'}); // Jam Daftar

                const actionCell: HTMLTableCellElement = row.insertCell(); // Aksi
                const deleteBtn: HTMLButtonElement = document.createElement('button');
                deleteBtn.innerHTML = '<i class="fas fa-trash"></i>';
                deleteBtn.className = 'btn-delete';
                deleteBtn.onclick = (): Promise<void> => deletePatient(item.id);
                actionCell.appendChild(deleteBtn);
            });
        }
    }

    // Make changeStatus globally accessible for onclick in HTML
    // Declare changeStatus on the Window interface to avoid 'any' type assertion
    declare global { interface Window { changeStatus: (id: number, currentStatus: Patient['status']) => Promise<void>; } }
    window.changeStatus = async (id: number, currentStatus: Patient['status']): Promise<void> => {
        let nextStatus: Patient['status'];
        if (currentStatus === 'Menunggu') {
            nextStatus = 'Diperiksa';
        } else if (currentStatus === 'Diperiksa') {
            nextStatus = 'Selesai';
        } else {
            nextStatus = 'Menunggu'; // Cycle back to Menunggu
        }
        
        const response: Response = await fetch(`/api/pendaftaran/${id}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: nextStatus })
        });
        if (response.ok) {
            fetchPatients();
        } else {
            alert('Gagal mengubah status.');
        }
    };

    async function deletePatient(id: number): Promise<void> {
        if (confirm('Hapus data pendaftaran ini?')) {
            const response: Response = await fetch(`/api/pendaftaran/${id}`, { method: 'DELETE' });
            if (response.ok) {
                fetchPatients();
            } else {
                alert('Gagal menghapus pasien.');
            }
        }
    }

    patientForm.addEventListener('submit', async (event: Event): Promise<void> => {
        event.preventDefault(); // Mencegah halaman reload

        const namaPasienInput = document.getElementById('nama_pasien') as HTMLInputElement;
        const nikInput = document.getElementById('nik') as HTMLInputElement;
        const keluhanInput = document.getElementById('keluhan') as HTMLInputElement;
        const dokterSelect = document.getElementById('dokter') as HTMLSelectElement;
        const poliSelect = document.getElementById('poli') as HTMLSelectElement;
        const noHpInput = document.getElementById('no_hp') as HTMLInputElement;

        // Regex validation for NIK and Phone Number on frontend
        const nikRegex = /^\d{16}$/;
        const phoneRegex = /^\+?\d{9,15}$/;

        if (!nikRegex.test(nikInput.value)) {
            alert('NIK harus 16 digit angka.');
            return;
        }
        if (noHpInput.value && !phoneRegex.test(noHpInput.value)) {
            alert('Nomor HP tidak valid.');
            return;
        }

        const data: Partial<Patient> = {
            nama_pasien: namaPasienInput.value,
            nik: nikInput.value,
            keluhan: keluhanInput.value,
            dokter: dokterSelect.value,
            poli: poliSelect.value,
            no_hp: noHpInput.value
        };

        const response: Response = await fetch('/api/pendaftaran', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        if (response.ok) {
            patientForm.reset(); // Kosongkan formulir setelah submit
            fetchPatients();
        } else {
            const errorData = await response.json();
            alert(`Gagal mendaftarkan pasien: ${errorData.error || response.statusText}`);
        }
    });

    if (searchInput) {
        searchInput.addEventListener('input', (e: Event) => {
            const target = e.target as HTMLInputElement;
            const searchTerm: string = target.value.toLowerCase();
            const filtered: Patient[] = allPatients.filter((item: Patient) => 
                item.nama_pasien.toLowerCase().includes(searchTerm) || 
                item.nik.toLowerCase().includes(searchTerm)
            );
            displayPatients(filtered);
        });
    }

    fetchPatients();
});
