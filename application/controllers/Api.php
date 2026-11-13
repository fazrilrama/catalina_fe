<?php
defined('BASEPATH') or exit('No direct script access allowed');

require APPPATH . 'third_party/REST_Controller.php';
require APPPATH . 'third_party/Format.php';

use Restserver\Libraries\REST_Controller;

class Api extends REST_Controller
{
	private $captcha_sess_key = 'BGR_CATALINA3_ADMIN_CAPTCHA_ASD123';

	public function __construct()
	{
		parent::__construct();

		// Load these helper to create JWT tokens
		$this->config->load('jwt');
		$this->load->helper(['jwt', 'authorization']);

		if (!AUTHORIZATION::validateApiKey($this->input->get_request_header("x-api-key", ""))) {
			$this->response(['msg' => 'Otorisasi tidak valid!'], parent::HTTP_UNAUTHORIZED);
		}
	}

	// private function verify_request()
	// {
	// 	// Get all the headers
	// 	$headers = $this->input->request_headers();

	// 	// Extract the token
	// 	// $auth = explode(" ", $headers['Authorization']);
	// 	$auth = isset($headers['Authorization']) ? explode(" ", $headers['Authorization']) : [];

	// 	if (empty($auth) || $auth[0] !== "Bearer") {
	// 		$status = parent::HTTP_UNAUTHORIZED;
	// 		$response = ['status' => $status, 'msg' => 'Unauthorized Access!'];
	// 		$this->response($response, $status);
	// 		exit();
	// 	}
	// 	$token = $auth[1];

	// 	// Use try-catch
	// 	// JWT library throws exception if the token is not valid
	// 	try {
	// 		// Validate the token
	// 		// Successfull validation will return the decoded user data else returns false
	// 		$data = AUTHORIZATION::validateTimestamp($token);
	// 		if ($data === false) {
	// 			$status = parent::HTTP_UNAUTHORIZED;
	// 			$response = ['status' => $status, 'msg' => 'Invalid token'];
	// 			$this->response($response, $status);
	// 			exit();
	// 		} else {
	// 			return $data;
	// 		}
	// 	} catch (Exception $e) {
	// 		// Token is invalid
	// 		// Send the unathorized access message
	// 		$status = parent::HTTP_UNAUTHORIZED;
	// 		$response = ['status' => $status, 'msg' => 'Invalid token'];
	// 		$this->response($response, $status);
	// 	}
	// }

	private function verify_request()
	{
		// $_SERVER['HTTP_AUTHORIZATION'] lebih reliable dari request_headers() -
		// apache_request_headers() bisa balikin key lowercase ("authorization")
		// kalau request-nya lewat HTTP/2, bikin $headers['Authorization'] gak ketemu
		$authHeader = $_SERVER['HTTP_AUTHORIZATION']
			?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
			?? null;

		if ($authHeader === null) {
			$headers = array_change_key_case($this->input->request_headers(), CASE_UPPER);
			$authHeader = $headers['AUTHORIZATION'] ?? null;
		}

		$auth = $authHeader ? explode(" ", $authHeader) : [];

		if (empty($auth) || $auth[0] !== "Bearer") {
			$status = parent::HTTP_UNAUTHORIZED;
			$response = ['status' => $status, 'msg' => 'Unauthorized Access!'];
			$this->response($response, $status);
			exit();
		}
		$token = $auth[1];

		try {
			$data = AUTHORIZATION::validateTimestamp($token);
			if ($data === false) {
				$status = parent::HTTP_UNAUTHORIZED;
				$response = ['status' => $status, 'msg' => 'Invalid token'];
				$this->response($response, $status);
				exit();
			} else {
				return $data;
			}
		} catch (Exception $e) {
			$status = parent::HTTP_UNAUTHORIZED;
			$response = ['status' => $status, 'msg' => 'Invalid token'];
			$this->response($response, $status);
		}
	}


	private function filecheck()
	{
		$allowed_mime_type = [
			'application/pdf',
			'text/csv',
			'text/x-comma-separated-values',
			'application/vnd.ms-excel',
			'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			'application/msword',
			'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
			'application/vnd.ms-powerpoint',
			'application/vnd.openxmlformats-officedocument.presentationml.presentation',
			'image/jpeg',
			'image/png',
		];
		$file = $_FILES['appDocument']['name'];

		$mime = get_mime_by_extension($file);
		if (isset($file) && $file != "") {
			if (!in_array($mime, $allowed_mime_type)) {
				return 'Dimohon hanya untuk mengunggah file PDF/CSV/DOC/DOCX/XLS/XLSX/PPT/PPTX/JPG/JPEG/PNG';
			}
		} else {
			return 'Mohon memilih file untuk diunggah';
		}

		return false;
	}

	public function generate_captcha_get()
	{
		// load codeigniter captcha helper
		$this->load->helper('captcha');

		$words = array_merge(range('1', '9'), range('A', 'Z'));
		shuffle($words);
		$max_length = 5;
		$words = substr(implode($words), 0, $max_length);

		$vals = array(
			'word' => $words,
			'img_path' => FCPATH . './captcha/admin/',
			'img_url' => base_url() . 'captcha/admin/',
			'img_width' => 300,
			'img_height' => 50,
			'expiration' => 7200,
			'font_size' => 20,
			'font_path' => FCPATH . '/assets/fonts/Verdana.ttf',
			'colors' => array(
				'background' => array(255, 255, 255),
				'border' => array(255, 255, 255),
				'text' => array(0, 0, 0),
				'grid' => array(255, 40, 40),
			),
		);

		// create captcha image
		$cap = create_captcha($vals);

		// store the captcha word in a session
		$this->session->set_userdata($this->captcha_sess_key, $cap['word']);
		$status = parent::HTTP_OK;
		$response = ['status' => $status, 'data' => [
			'filename' => $cap['filename'],
			'word' => md5($cap['word'])
		]];
		$this->response($response, $status);
	}

	// login method

	public function login_post()
	{
		$email = $this->post('email');
		$password = $this->post('password');
		$captcha = $this->post('captcha');

		if ($email != null && $password != null) {
			$account = $this->Admins->getAdmin(['email' => $email]);

			if ($account) {
				if (password_verify($password, $account->password)) {
					$account->login_attempt = (int) $account->login_attempt;
					if ($account->login_attempt < 2) {
						$token = AUTHORIZATION::generateToken([
							'id' => $account->id,
							'name' => $account->name,
							'email' => $account->email,
							'auth_level' => $account->auth_level,
							'timestamp' => now(),
						]);

						$this->Admins->updateLoginAttempt($account->id);

						$this->load->library('user_agent');

						$agent = 'No Data';
						if ($this->agent->is_browser()) {
							$agent = $this->agent->browser() . ' ' . $this->agent->version();
						} elseif ($this->agent->is_mobile()) {
							$agent = $this->agent->mobile();
						}

						$this->Log_login->insertLogLogin([
							'captcha' => $captcha,
							'email' => $account->email,
							'authtype' => $account->auth_level === '1' ? 'superadmin' : 'admin',
							'browser' => $agent,
							'platform' => $this->agent->platform(),
							'ip' => $this->input->ip_address(),
						]);

						$status = parent::HTTP_OK;
						$response = ['status' => $status, 'token' => $token];
						$this->response($response, $status);
					} else {
						$this->response(['msg' => 'Your account has been blocked, please contact the administrator'], parent::HTTP_UNAUTHORIZED);
					}
				} else {
					$max_attempt = 2;
					if ($account->login_attempt < $max_attempt) {
						$loginAttempt = $account->login_attempt + 1;
						$loginChances = (int) $max_attempt - (int) $account->login_attempt;
						$this->Admins->updateLoginAttempt($account->id, $loginAttempt);
						$this->response(['msg' => 'You have ' . $loginChances . ' left to login'], parent::HTTP_UNAUTHORIZED);
					} else {
						$this->response(['msg' => 'Your account has been blocked, please contact the administrator'], parent::HTTP_UNAUTHORIZED);
					}
				}
			} else {
				$this->response(['msg' => 'Account not found, please check the email'], parent::HTTP_UNAUTHORIZED);
			}
		} else {
			$this->response(['msg' => 'Email or password not filled!'], parent::HTTP_UNAUTHORIZED);
		}
	}

	public function token_check_get()
	{
		$data = $this->verify_request();

		if ($data) {
			$status = parent::HTTP_OK;
			$response = ['status' => $status, 'data' => 'success'];
			$this->response($response, $status);
		} else {
			$status = parent::HTTP_UNAUTHORIZED;
			$response = ['status' => $status, 'msg' => 'Invalid token'];
			$this->response($response, $status);
		}
	}

	public function apps_get()
	{
		$this->verify_request();

		$apps = $this->Applications->getApplicationsList();

		$status = parent::HTTP_OK;
		$response = ['status' => $status, 'data' => ['apps' => $apps]];
		$this->response($response, $status);
	}

	public function apps_post()
	{
		$this->verify_request();

		$app_name = $this->post('app_name');
		$stands_for = $this->post('stands_for');
		$description = $this->post('description');
		$link = $this->post('link');
		$category = $this->post('category');

		if ($app_name && $link && $category) {
			$this->form_validation->set_rules('app_name', 'Application Name', 'required');
			$this->form_validation->set_rules('link', 'URL', 'required');
			$this->form_validation->set_rules('category', 'Category', 'required');

			if ($this->form_validation->run() != FALSE) {
				$data = [
					'app_name' => $app_name,
					'stands_for' => $stands_for,
					'description' => $description,
					'link' => $link,
					'category' => $category,
				];

				$upserted = $this->Applications->upsertApplication($data, !!$this->post('id') ? $this->post('id') : null);

				if ($upserted) {
					$status = parent::HTTP_CREATED;
					$response = ['status' => $status, 'data' => 'success'];
					$this->response($response, $status);
				} else {
					$status = parent::HTTP_UNPROCESSABLE_ENTITY;
					$response = ['status' => $status, 'msg' => 'Unable to insert app data!'];
					$this->response($response, $status);
				}
			} else {
				$status = parent::HTTP_UNPROCESSABLE_ENTITY;
				$response = ['status' => $status, 'msg' => validation_errors()];
				$this->response($response, $status);
			}
		} else {
			$status = parent::HTTP_UNPROCESSABLE_ENTITY;
			$response = ['status' => $status, 'msg' => 'Required fields empty!'];
			$this->response($response, $status);
		}
	}

	public function app_get($category = null, $app_name = null)
	{
		$this->verify_request();

		if ($category && $app_name) {
			$appData = $this->Applications->getApplication(urldecode($category), urldecode($app_name));

			if (!$appData) {
				$status = parent::HTTP_UNPROCESSABLE_ENTITY;
				$response = ['status' => $status, 'msg' => 'Category and/or app not found!'];
				$this->response($response, $status);
			}

			$documents = $this->Documents->getDocuments(['app_id' => $appData->id]);

			$docTypes = [
				'User Requirement' => 0,
				'SRS' => 0,
				'UAT Internal' => 0,
				'UAT External' => 0,
				'Manual Book' => 0,
				'SKD' => 0,
				'Training' => 0,
				'Lainnya' => 0,
			];

			for ($i = 0; $i < count($documents); $i++) {
				$fileHead = array_change_key_case(get_headers(base_url("uploads/documents/" . $documents[$i]->file_name), 1));

				$size = isset($fileHead['content-length']) ? $fileHead['content-length'] : 0;

				if (!$size) {
					$size = -1;
				}

				$documents[$i]->size = $size;
				$fileNameParts = explode(".", $documents[$i]->file_name);
				$documents[$i]->ext = strtoupper(end($fileNameParts));
				try {
					$docTypes[$documents[$i]->type] += 1;
				} catch (Exception $e) {
					continue;
				}
			}

			$status = parent::HTTP_OK;
			$response = ['status' => $status, 'data' => [
				'title' => $appData->app_name,
				'app_info' => $appData,
				'documents' => $documents,
				'doc_types' => $docTypes,
			]];
			$this->response($response, $status);
		}

		$status = parent::HTTP_UNPROCESSABLE_ENTITY;
		$response = ['status' => $status, 'msg' => 'Required fields empty!'];
		$this->response($response, $status);
	}

	public function docs_post($categoryRaw, $appNameRaw)
	{
		$this->verify_request();

		if ($categoryRaw && $appNameRaw) {
			$category = urldecode($categoryRaw);
			$app_name = urldecode($appNameRaw);

			if ($appData = $this->Applications->getApplication($category, $app_name)) {
				$this->load->helper('file');
				$filesNotValid = $this->filecheck();

				if (!!$filesNotValid) {
					$status = parent::HTTP_UNPROCESSABLE_ENTITY;
					$response = ['status' => $status, 'msg' => $filesNotValid];
					$this->response($response, $status);
				}

				$fileName = preg_replace('/\s+/', '_', str_replace('&', '', $_FILES['appDocument']['name']));
				$fileExists = $this->Documents->getDocumentByFileName($fileName, $appData->id);

				if (!$fileExists) {
					$_FILES['file']['name'] = $_FILES['appDocument']['name'];
					$_FILES['file']['type'] = $_FILES['appDocument']['type'];
					$_FILES['file']['tmp_name'] = $_FILES['appDocument']['tmp_name'];
					$_FILES['file']['error'] = $_FILES['appDocument']['error'];
					$_FILES['file']['size'] = $_FILES['appDocument']['size'];

					$config['upload_path'] = APPPATH . '../uploads/documents/';
					$config['allowed_types'] = 'pdf|csv|doc|docx|xls|xlsx|ppt|pptx|jpg|jpeg|png';
					$config['max_size'] = 50 * 1024;

					$this->load->library('upload', $config);

					if ($this->upload->do_upload('file')) {
						$insert = $this->Documents->upsertDocument([
							'file_name' => $this->upload->data()['file_name'],
							'app_id' => $appData->id,
							'type' => $this->post('docType'),
						]);

						if ($insert) {
							$status = parent::HTTP_CREATED;
							$response = ['status' => $status, 'data' => [
								'name' => $this->upload->data()['file_name'],
								'type' => $this->post('docType'),
							]];
							$this->response($response, $status);
						} else {
							$status = parent::HTTP_UNPROCESSABLE_ENTITY;
							$response = ['status' => $status, 'msg' => 'Cannot be uploaded!'];
							$this->response($response, $status);
						}
					}
				} else {
					$status = parent::HTTP_UNPROCESSABLE_ENTITY;
					$response = ['msg' => 'File already exists!'];
					$this->response($response, $status);
				}
			}
		}

		$status = parent::HTTP_UNPROCESSABLE_ENTITY;
		$response = ['status' => $status, 'msg' => 'Required fields empty!'];
		$this->response($response, $status);
	}

	public function docs_put($categoryRaw, $appNameRaw)
	{
		$this->verify_request();

		if ($categoryRaw && $appNameRaw) {
			$category = urldecode($categoryRaw);
			$app_name = urldecode($appNameRaw);

			if ($appData = $this->Applications->getApplication($category, $app_name)) {
				if ($this->put('id')) {
					$id = $this->put('id');

					$existingDocument = $this->Documents->getDocument(['id' => $id, 'app_id' => $appData->id]);

					if (!$existingDocument) {
						$status = parent::HTTP_UNPROCESSABLE_ENTITY;
						$response = ['status' => $status, 'msg' => 'Invalid document id!'];
						$this->response($response, $status);
					}

					$updated = $this->Documents->upsertDocument([
						'type' => $this->put('type'),
					], $id);

					if ($updated) {
						$status = parent::HTTP_OK;
						$response = ['status' => $status, 'data' => 'success'];
						$this->response($response, $status);
					} else {
						$status = parent::HTTP_UNPROCESSABLE_ENTITY;
						$response = ['status' => $status, 'msg' => 'Cannot be changed!'];
						$this->response($response, $status);
					}
				}
			}
		}

		$status = parent::HTTP_UNPROCESSABLE_ENTITY;
		$response = ['status' => $status, 'msg' => 'Required fields empty!'];
		$this->response($response, $status);
	}

	public function docs_delete($categoryRaw, $appNameRaw, $id)
	{
		$this->verify_request();

		if ($categoryRaw && $appNameRaw && $id) {
			$category = urldecode($categoryRaw);
			$app_name = urldecode($appNameRaw);

			if ($appData = $this->Applications->getApplication($category, $app_name)) {
				$fileData = $this->Documents->getDocument(['id' => $id, 'app_id' => $appData->id]);
				$delete = $this->Documents->deleteDocument(['id' => $id, 'app_id' => $appData->id]);

				if ($delete) {
					$fileLoc = FCPATH . './uploads/documents/' . $fileData->file_name;

					if (is_readable($fileLoc) && unlink($fileLoc)) {
						$status = parent::HTTP_OK;
						$response = ['status' => $status, 'data' => 'success'];
						$this->response($response, $status);
					} else {
						$status = parent::HTTP_UNPROCESSABLE_ENTITY;
						$response = ['status' => $status, 'msg' => 'Cannot be changed!'];
						$this->response($response, $status);
					}
				} else {
					$status = parent::HTTP_UNPROCESSABLE_ENTITY;
					$response = ['status' => $status, 'msg' => 'Unable to process!'];
					$this->response($response, $status);
				}
			}
		}

		$status = parent::HTTP_UNPROCESSABLE_ENTITY;
		$response = ['status' => $status, 'msg' => 'Required fields empty!'];
		$this->response($response, $status);
	}

	public function admins_get()
	{
		$data = $this->verify_request();

		if ($data->auth_level === "1") {
			$status = parent::HTTP_OK;
			$response = ['status' => $status, 'data' => [
				'admins' => $this->Admins->getAdmins()
			]];
			$this->response($response, $status);
		}

		$status = parent::HTTP_UNPROCESSABLE_ENTITY;
		$response = ['status' => $status, 'msg' => 'Unauthorized!'];
		$this->response($response, $status);
	}

	public function admins_post()
	{
		$data = $this->verify_request();

		if ($data->auth_level === "1") {
			$this->form_validation->set_rules('name', 'Name', 'required');
			$this->form_validation->set_rules('email', 'Email', 'required|valid_email');
			$this->form_validation->set_rules('password', 'Password', 'required');
			$this->form_validation->set_rules('authLevel', 'Auth Level', 'required');

			if ($this->form_validation->run() != FALSE) {
				$adminData = [
					'name' => $this->post('name'),
					'email' => $this->post('email'),
					'password' => password_hash($this->post('password'), PASSWORD_DEFAULT),
					'auth_level' => $this->post('authLevel'),
				];

				$registerAdmin = $this->Admins->insertAdmin($adminData);

				if ($registerAdmin) {
					$status = parent::HTTP_CREATED;
					$response = ['status' => $status, 'data' => 'success'];
					$this->response($response, $status);
				} else {
					$status = parent::HTTP_UNPROCESSABLE_ENTITY;
					$response = ['status' => $status, 'msg' => 'Admin cannot be added!'];
					$this->response($response, $status);
				}
			} else {
				$status = parent::HTTP_UNPROCESSABLE_ENTITY;
				$response = ['status' => $status, 'msg' => validation_errors()];
				$this->response($response, $status);
			}
		}

		$status = parent::HTTP_UNPROCESSABLE_ENTITY;
		$response = ['status' => $status, 'msg' => 'Unauthorized!'];
		$this->response($response, $status);
	}

	public function admins_change_post()
	{
		$data = $this->verify_request();

		if ($data->auth_level === "1") {
			if ($this->post('id') && $this->post('password')) {
				$this->form_validation->set_rules('id', 'ID', 'required');
				$this->form_validation->set_rules('password', 'New Password', 'required');

				if ($this->form_validation->run() != FALSE) {
					$changePass = $this->Admins->editAdmin(['password' => password_hash($this->post('password'), PASSWORD_DEFAULT)], $this->post('id'));

					if ($changePass) {
						$status = parent::HTTP_CREATED;
						$response = ['status' => $status, 'data' => 'success'];
						$this->response($response, $status);
					} else {
						$status = parent::HTTP_UNPROCESSABLE_ENTITY;
						$response = ['status' => $status, 'msg' => 'Cannot change password!'];
						$this->response($response, $status);
					}
				} else {
					$status = parent::HTTP_UNPROCESSABLE_ENTITY;
					$response = ['status' => $status, 'msg' => validation_errors()];
					$this->response($response, $status);
				}
			}
		}

		$status = parent::HTTP_UNPROCESSABLE_ENTITY;
		$response = ['status' => $status, 'msg' => 'Unauthorized!'];
		$this->response($response, $status);
	}

	public function admins_delete($id)
	{
		$data = $this->verify_request();

		if ($data->auth_level === "1") {
			if ($id) {
				$deleteAdmin = $this->Admins->deleteAdmin($id);

				if ($deleteAdmin) {
					$status = parent::HTTP_NO_CONTENT;
					$this->response($status);
				} else {
					$status = parent::HTTP_UNPROCESSABLE_ENTITY;
					$response = ['status' => $status, 'msg' => 'Cannot delete admin!'];
					$this->response($response, $status);
				}
			}
		}

		$status = parent::HTTP_UNPROCESSABLE_ENTITY;
		$response = ['status' => $status, 'msg' => 'Unauthorized!'];
		$this->response($response, $status);
	}

	public function loglogininfo_post()
	{
		$this->verify_request();

		$app_name = $this->post('app_name');
		$category = $this->post('category');
		$logloginurl = $this->post('logloginurl');
		$xapikey = $this->post('xapikey');
		$bearer = $this->post('bearer');

		if ($app_name && $category) {
			$this->form_validation->set_rules('app_name', 'Application Name', 'required');
			$this->form_validation->set_rules('category', 'Category', 'required');
			$this->form_validation->set_rules('logloginurl', 'Log Login Url', 'required');
			$this->form_validation->set_rules('xapikey', 'X-Api-Key', 'required');
			$this->form_validation->set_rules('bearer', 'Bearer', 'required');

			if ($this->form_validation->run() != FALSE) {
				$data = [
					'logloginurl' => $logloginurl,
					'xapikey' => $xapikey,
					'bearer' => $bearer,
				];

				$existingApp = $this->Applications->getApplication($category, $app_name);

				if (!!$existingApp) {
					$upserted = $this->Applications->upsertApplication($data, $existingApp->id);

					if ($upserted) {
						$status = parent::HTTP_CREATED;
						$response = ['status' => $status, 'data' => 'success'];
						$this->response($response, $status);
					} else {
						$status = parent::HTTP_UNPROCESSABLE_ENTITY;
						$response = ['status' => $status, 'msg' => 'Unable to insert app data!'];
						$this->response($response, $status);
					}
				} else {
					$status = parent::HTTP_UNPROCESSABLE_ENTITY;
					$response = ['status' => $status, 'msg' => 'Required fields empty!'];
					$this->response($response, $status);
				}
			} else {
				$status = parent::HTTP_UNPROCESSABLE_ENTITY;
				$response = ['status' => $status, 'msg' => validation_errors()];
				$this->response($response, $status);
			}
		} else {
			$status = parent::HTTP_UNPROCESSABLE_ENTITY;
			$response = ['status' => $status, 'msg' => 'Required fields empty!'];
			$this->response($response, $status);
		}
	}

	public function logins_get($appNameRaw)
	{
		$this->verify_request();

		if ($appNameRaw) {
			if ($appData = $this->Applications->getApplication(null, urldecode($appNameRaw))) {
				$logins = $this->Daily_logins->getDailyLogins($appData->id);

				$lastUpdate = "";

				foreach ($logins as $i => $login) {
					if ($login->updated_at > $lastUpdate) {
						$lastUpdate = $login->updated_at;
					}

					unset($logins[$i]->updated_at);
				}

				$lastUpdateTimestamp = "";

				if ($lastUpdate !== "") {
					$lastUpdateTimestamp = DateTime::createFromFormat('Y-m-d H:i:s', $lastUpdate)->getTimestamp(); // UTC server
				}

				$status = parent::HTTP_OK;
				$response = ['status' => $status, 'data' => [
					'last_update' => $lastUpdateTimestamp,
					'logins' => $logins
				]];
				$this->response($response, $status);
			}
		}

		$status = parent::HTTP_UNPROCESSABLE_ENTITY;
		$response = ['status' => $status, 'msg' => 'Required fields empty!'];
		$this->response($response, $status);
	}

	public function logins_refresh_get($category = null, $app_name = null)
	{
		$this->verify_request();

		if ($category && $app_name) {
			if ($app = $this->Applications->getApplication(urldecode($category), urldecode($app_name))) {
				$ch = curl_init();
				$url = $app->logloginurl;
				curl_setopt($ch, CURLOPT_URL, $url);
				curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
				curl_setopt($ch, CURLOPT_HTTPHEADER, array(
					'Content-Type: application/json',
					'x-api-key: ' . $app->xapikey,
					'Authorization: Bearer ' . $app->bearer,
				));

				$response = curl_exec($ch);
				$statusR = "SUCCESS";

				if (curl_errno($ch)) {
					$statusR = curl_error($ch);
					curl_close($ch);
				} else {
					$result = json_decode($response);
					curl_close($ch);

					try {
						if ($result === null) {
							throw new Exception("Response null or not iterable");
						}

						foreach ($result as $date => $count) {
							$this->Daily_logins->upsertDailyLogin([
								'app_id' => $app->id,
								'login_date' => $date,
								'count' => $count,
							]);
						}
					} catch (Exception $e) {
						$statusR = $e->getMessage();
					}
				}

				if ($statusR === "SUCCESS") {
					$status = parent::HTTP_OK;
					$response = ['status' => $status, 'data' => "success"];
					$this->response($response, $status);
				} else {
					$status = parent::HTTP_UNPROCESSABLE_ENTITY;
					$response = ['status' => $status, 'msg' => $statusR];
					$this->response($response, $status);
				}
			}
		}

		$status = parent::HTTP_UNPROCESSABLE_ENTITY;
		$response = ['status' => $status, 'msg' => 'Required fields empty!'];
		$this->response($response, $status);
	}

	public function monthlogins_get()
	{
		$this->verify_request();

		$logins = $this->Daily_logins->getDailyLoginsMonthly();

		$loginArray = [];
		$lastUpdate = "";

		foreach ($logins as $login) {
			$loginArray[$login->monthyear][] = [$login->app_name => $login->count];

			if ($login->last_update > $lastUpdate) {
				$lastUpdate = $login->last_update;
			}
		}

		foreach ($loginArray as $monthyear => $loginItem) {
			$temp = $loginItem;

			usort($temp, function ($a, $b) {
				$aValue = array_values($a)[0];
				$bValue = array_values($b)[0];

				if ($aValue == $bValue) {
					return 0;
				}
				return ($aValue > $bValue) ? -1 : 1;
			});

			$loginArray[$monthyear] = $temp;
		}

		$lastUpdateTimestamp = "";

		if ($lastUpdate !== "") {
			$lastUpdateTimestamp = DateTime::createFromFormat('Y-m-d H:i:s', $lastUpdate)->getTimestamp(); // UTC server
		}

		$status = parent::HTTP_OK;
		$response = ['status' => $status, 'data' => $loginArray, 'last_update' => $lastUpdateTimestamp];
		$this->response($response, $status);
	}

	public function daily_logins_get()
	{
		$apps = $this->Applications->getApplications();

		$appStatus = [];

		foreach ($apps as $app) {
			if ($app->xapikey && $app->bearer) {
				$ch = curl_init();
				$url = $app->logloginurl;
				curl_setopt($ch, CURLOPT_URL, $url);
				curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
				curl_setopt($ch, CURLOPT_HTTPHEADER, array(
					'Content-Type: application/json',
					'x-api-key: ' . $app->xapikey,
					'Authorization: Bearer ' . $app->bearer,
				));

				$response = curl_exec($ch);
				$status = "SUCCESS";

				if (curl_errno($ch)) {
					$status = curl_error($ch);
					curl_close($ch);
				} else {
					$result = json_decode($response);
					curl_close($ch);

					try {
						if ($result === null) {
							throw new Exception("Response null or not iterable");
						}

						foreach ($result as $date => $count) {
							$this->Daily_logins->upsertDailyLogin([
								'app_id' => $app->id,
								'login_date' => $date,
								'count' => $count,
							]);
						}
					} catch (Exception $e) {
						$status = $e->getMessage();
					}
				}

				$appStatus[$app->app_name] = $status;
			}
		}

		$curdate = new DateTime("now", new DateTimeZone('Asia/Jakarta'));

		$status = parent::HTTP_CREATED;
		$response = ['status' => $status, 'exectime' => $curdate->format('Y-m-d H:i:s'), 'data' => $appStatus];

		$fp = fopen('cronlog.log', 'a');
		fwrite($fp, json_encode($response) . "\n");
		fclose($fp);

		$this->response($response, $status);
	}
}

/* End of file Api.php */
