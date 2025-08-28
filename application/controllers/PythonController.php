<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class PythonController extends CI_Controller {
    public function index() {
        echo "Hello World";
    }

    public function run() {
        // Lokasi file Python
        $pythonScript = APPPATH . 'scripts/script.py';

        // Jalankan file Python menggunakan shell_exec
        // $output = shell_exec("python3 " . escapeshellcmd($pythonScript));

        // Tampilkan output di browser
        echo nl2br($pythonScript);
        // echo nl2br($output);
    }
}
