<?php
defined('BASEPATH') or exit('No direct script access allowed');

class Documents extends CI_Model
{
	public function __construct()
	{
		parent::__construct();
	}

	public function upsertDocument($docData, $id = null)
	{
		if (!!$id) {
			$this->db->set($docData)->where('id', $id)->update('documents');
		} else {
			$this->db->insert('documents', $docData);
		}

		return $this->db->affected_rows() > 0;
	}

	public function getDocuments($where)
	{
		return $this->db->where($where)->order_by('created_at', 'DESC')->get('documents')->result();
	}

	public function deleteDocument($where)
	{
		return $this->db->where($where)->delete('documents');
	}

	public function getDocument($where)
	{
		return $this->db->where($where)->get('documents')->row();
	}

	public function getDocumentByFileName($docName, $appId)
	{
		return $this->db->where(['file_name' => $docName, 'app_id' => $appId])->get('documents')->result();
	}
}
