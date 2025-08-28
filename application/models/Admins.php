<?php
defined('BASEPATH') or exit('No direct script access allowed');

class Admins extends CI_Model
{
    private $table = 'admins';

    public function __construct()
    {
        parent::__construct();
    }

    public function getAdmin($data = null)
    {
        return $data != null ? $this->db->select(['id', 'email', 'name', 'login_attempt', 'auth_level', 'password'])->where($data)->get($this->table)->row() : false;
    }

    public function updateLoginAttempt($id = null, $loginAttempt = 0)
    {
        return $this->db->set('login_attempt', $loginAttempt)->where('id', $id)->update($this->table);
    }

    public function insertAdmin($adminData = null)
    {
        if (!!$adminData) {
            $this->db->insert($this->table, $adminData);
            return $this->db->affected_rows() > 0;
        }

        return false;
    }

    public function deleteAdmin($id = null)
    {
        if (!!$id) {
            $this->db->where('id', $id)->delete($this->table);

            return $this->db->affected_rows() > 0;
        }

        return false;
    }

    public function editAdmin($adminData = null, $id = null)
    {
        if ($adminData && $id) {
            $this->db->where('id', $id);
            $this->db->update($this->table, $adminData);
            return $this->db->affected_rows() > 0;
        }

        return false;
    }

    public function getAdmins()
    {
        return $this->db->get($this->table)->result();
    }
}
