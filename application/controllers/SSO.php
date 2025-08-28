<?php
defined('BASEPATH') or exit('No direct script access allowed');

require APPPATH . 'third_party/REST_Controller.php';
require APPPATH . 'third_party/Format.php';

use Restserver\Libraries\REST_Controller;

class SSO extends REST_Controller
{
	public function __construct()
	{
		parent::__construct();
		$this->load->config('sso');
		$this->load->library('form_validation');
		$this->load->library('user_agent');

		// Load these helper to create JWT tokens
		$this->load->helper(['jwt', 'authorization']);
	}

	public function getAccessToken_post()
	{
		$app_id = $this->post('appid');
		$pass = $this->post('passwd');
		$timestamp = time();
		$isValid = array_filter($this->config->item('sso_direct_link_token_acc'), function ($d) use ($app_id, $pass) {
			return $d['appid'] === $app_id && $d['passwd'] === $pass;
		});
		if ($isValid != null) {
			$encStr = openssl_encrypt(
				json_encode([
					'appid' => $app_id,
					'passwd' => $pass,
					'timestamp' => $timestamp
				], JSON_UNESCAPED_SLASHES),
				$this->config->item('sso_enc_method'),
				$this->config->item('sso_enc_key'),
				0,
				$this->config->item('sso_enc_salt')
			);
			$this->response([
				'success' => true,
				'message' => "OK",
				'data' => ['accessToken' => $encStr],
			], parent::HTTP_OK);
		} else {
			echo json_encode($this->Response(401, false, "Unauthorized", null));
			die();

			$this->response([
				'success' => false,
				'message' => "Unauthorized",
				'data' => null,
			], parent::HTTP_UNAUTHORIZED);
		}
	}

	public function createSSOLoginLink_post()
	{
		$this->validateAcessToken();
		$data = $this->input->raw_input_stream;
		$data = json_decode($data);
		if ($data == null) {
			$this->response([
				'success' => false,
				'message' => "Data is required",
				'data' => null,
			], parent::HTTP_BAD_REQUEST);
		}

		$data->timestamp = time();
		if (!$this->SSODataValidation($data)) {
			$this->response([
				'success' => false,
				'message' => "SSO data is not valid format",
				'data' => null,
			], parent::HTTP_BAD_REQUEST);
		}

		if (!($account = $this->Admins->getAdmin(['email' => $data->identity]))) {
			$this->response([
				'success' => false,
				'message' => "SSO data is not valid format",
				'data' => null,
			], parent::HTTP_BAD_REQUEST);
		}

		// get token
		$account->login_attempt = (int) $account->login_attempt;
		if ($account->login_attempt < 2) {
			$token = AUTHORIZATION::generateToken([
				'id' => $account->id,
				'name' => $account->name,
				'email' => $account->email,
				'auth_level' => $account->auth_level,
				'timestamp' => now(),
			]);

			$agent = 'No Data';
			if ($this->agent->is_browser()) {
				$agent = $this->agent->browser() . ' ' . $this->agent->version();
			} elseif ($this->agent->is_mobile()) {
				$agent = $this->agent->mobile();
			}

			$this->Log_login->insertLogLogin([
				'captcha' => 'nosso',
				'email' => $account->email,
				'authtype' => $account->auth_level === '1' ? 'superadmin' : 'admin',
				'browser' => $agent,
				'platform' => $this->agent->platform(),
				'ip' => $this->input->ip_address(),
			]);

			$this->response([
				'success' => true,
				'message' => "SSO link successfuly generated",
				'data' => site_url('login?token=' . base64_encode($token)),
			], parent::HTTP_OK);			
		} else {
			$this->response([
				'success' => false,
				'message' => "Your account has been blocked, please contact the administrator",
				'data' => null,
			], parent::HTTP_UNAUTHORIZED);
		}
	}

	private function SSODataValidation($data)
	{
		return isset($data->identity)
			&& isset($data->signature)
			&& isset($data->timestamp)
			&& $data->signature === $this->config->item('sso_app_signature')
			&& $data->timestamp + $this->config->item('sso_direct_link_expire') >= time();
	}

	private function TokenDataValidation($data)
	{
		return isset($data->appid)
			&& isset($data->passwd)
			&& isset($data->timestamp)
			&& $data->timestamp + $this->config->item('sso_direct_link_token_expire') >= time();
	}

	private function validateAcessToken()
	{
		$token = $this->input->get_request_header($this->config->item('sso_direct_link_token_key'), TRUE);
		$decStr = openssl_decrypt(
			$token,
			$this->config->item('sso_enc_method'),
			$this->config->item('sso_enc_key'),
			0,
			$this->config->item('sso_enc_salt')
		);
		$data = json_decode($decStr);
		if (!$this->TokenDataValidation($data)) {
			echo json_encode($this->Response(400, false, "Token is not valid!", null));
			die();
		}
		$app_id = $data->appid;
		$pass = $data->passwd;
		$isValid = array_filter($this->config->item('sso_direct_link_token_acc'), function ($d) use ($app_id, $pass) {
			return $d['appid'] === $app_id && $d['passwd'] === $pass;
		});
		if (!$isValid) {
			echo json_encode($this->Response(401, false, "Unauthorized", null));
			die();
		}
	}
}
